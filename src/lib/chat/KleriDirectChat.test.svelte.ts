import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import KleriDirectChat from './KleriDirectChat.svelte';
import { directMessageRows, type DirectMessage } from './direct.js';

const contact = { name: 'Anika Rao', online: true };
const first: DirectMessage = {
	id: '1',
	sender: 'me',
	sentAt: '2026-05-12T18:25:00Z',
	text: 'Meet at 3?',
	status: 'read'
};

describe('KleriDirectChat', () => {
	afterEach(cleanup);

	it('groups within five minutes but splits on local midnight, gaps, sender and receipt', () => {
		const rows = directMessageRows(
			[
				first,
				{ ...first, id: '2', sentAt: '2026-05-12T18:29:00Z' },
				{ ...first, id: '3', sentAt: '2026-05-12T18:30:00Z' },
				{ ...first, id: '4', sentAt: '2026-05-12T18:36:00Z' },
				{ ...first, id: '5', sentAt: '2026-05-12T18:37:00Z', status: 'sent' },
				{ ...first, id: '6', sentAt: '2026-05-12T18:38:00Z', sender: 'contact' }
			],
			'en-US',
			'Asia/Kolkata'
		);
		expect(rows.map((row) => row.lastInRun)).toEqual([false, true, true, true, true, true]);
		expect(rows.filter((row) => row.showDay).map((row) => row.day)).toEqual([
			'May 12, 2026',
			'May 13, 2026'
		]);
		expect(rows[5].status).toBeUndefined();
	});

	it('renders literal messages, timestamps and a single outgoing receipt for a run', () => {
		const messages: DirectMessage[] = [
			first,
			{ ...first, id: '2', text: 'See you there' },
			{ ...first, id: '3', sender: 'contact', text: '**OK** <b>thanks</b>' }
		];
		const { container } = render(KleriDirectChat, {
			props: { contact, messages, onSubmit: vi.fn(), timeZone: 'UTC' }
		});
		expect(screen.getByRole('heading', { name: 'Anika Rao' })).toBeInTheDocument();
		expect(screen.getByRole('status')).toHaveTextContent('Online');
		expect(screen.getByRole('log')).toHaveTextContent('**OK** <b>thanks</b>');
		expect(screen.getByText('Read')).toBeInTheDocument();
		expect(container.querySelectorAll('time')).toHaveLength(3);
		expect(screen.getByText('See you there')).toHaveAttribute('data-align', 'end');
		expect(screen.getByText('**OK** <b>thanks</b>')).toHaveAttribute('data-align', 'start');
	});

	it('announces typing, supports translated labels and sends a trimmed first message', async () => {
		const onSubmit = vi.fn();
		render(KleriDirectChat, {
			props: { contact, messages: [], typing: true, labels: { send: 'Send now' }, onSubmit }
		});
		expect(screen.getByText('Send your first message to Anika Rao.')).toBeInTheDocument();
		expect(screen.getByRole('status')).toHaveTextContent('Anika Rao Typing…');
		expect(screen.getByRole('button', { name: 'Send now' })).toBeDisabled();
		const field = screen.getByRole('textbox');
		await fireEvent.input(field, { target: { value: '  Hello\nAnika  ' } });
		await fireEvent.keyDown(field, { key: 'Enter', shiftKey: true });
		expect(onSubmit).not.toHaveBeenCalled();
		await fireEvent.keyDown(field, { key: 'Enter' });
		expect(onSubmit).toHaveBeenCalledWith({ text: 'Hello\nAnika', files: [] });
		expect(field).toHaveValue('');
	});

	it('keeps consecutive failures independently retryable', async () => {
		const onRetry = vi.fn();
		const messages: DirectMessage[] = [
			{ ...first, status: 'failed' },
			{ ...first, id: '2', status: 'failed' }
		];
		render(KleriDirectChat, { props: { contact, messages, onRetry, onSubmit: vi.fn() } });
		const retries = screen.getAllByRole('button', { name: 'Retry' });
		expect(retries).toHaveLength(2);
		await fireEvent.click(retries[1]);
		expect(onRetry).toHaveBeenCalledWith('2');
	});

	it('handles files without text and omits unsafe links', async () => {
		const onSubmit = vi.fn();
		const files = [new File(['hello'], 'draft.txt', { type: 'text/plain' })];
		const messages: DirectMessage[] = [
			{
				id: 'doc',
				sender: 'contact',
				sentAt: 0,
				files: [
					{ type: 'file', mediaType: 'text/plain', url: '/notes.txt', filename: 'notes.txt' },
					{ type: 'file', mediaType: 'text/plain', url: 'javascript:alert(1)', filename: 'bad.txt' }
				]
			}
		];
		render(KleriDirectChat, { props: { contact, messages, onSubmit, allowFiles: true, files } });
		expect(screen.getByRole('link')).toHaveAttribute('href', '/notes.txt');
		expect(screen.getByText('bad.txt')).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: 'Send' }));
		expect(onSubmit).toHaveBeenCalledWith({ text: '', files });
		expect(screen.queryByText('draft.txt')).toBeNull();
	});
});
