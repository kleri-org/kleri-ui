import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import KleriChat from './KleriChat.svelte';
import type { ChatKnownPart, ChatMessage } from './types.js';

const conversation: (Omit<ChatMessage, 'parts'> & { parts: ChatKnownPart[] })[] = [
	{ id: 'u1', role: 'user', parts: [{ type: 'text', text: 'Run the tests' }] },
	{
		id: 'a1',
		role: 'assistant',
		parts: [
			{ type: 'reasoning', text: 'Use the components project.', state: 'done' },
			{
				type: 'tool-run_tests',
				toolCallId: 'c1',
				state: 'output-available',
				input: { project: 'components' },
				output: '6 passed'
			},
			{
				type: 'tool-deploy',
				toolCallId: 'c2',
				state: 'output-error',
				errorText: 'not authenticated'
			},
			{ type: 'text', text: 'All **green**. <script>alert(1)</script>' },
			{ type: 'source-url', sourceId: 's1', url: 'https://ui.kleri.org/docs', title: 'Docs' }
		]
	}
];

function setup(props: Record<string, unknown> = {}) {
	const onSubmit = vi.fn();
	const result = render(KleriChat, { props: { messages: conversation, onSubmit, ...props } });
	return { ...result, onSubmit };
}

describe('KleriChat', () => {
	afterEach(() => cleanup());

	it('shows the empty state and sends a picked suggestion', async () => {
		const { onSubmit } = setup({ messages: [], suggestions: ['Compare the brand colors'] });

		expect(screen.getByRole('heading', { name: 'What should we build?' })).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: 'Compare the brand colors' }));
		expect(onSubmit).toHaveBeenCalledWith({ text: 'Compare the brand colors', files: [] });
	});

	it('renders user and assistant turns inside a labelled log', () => {
		setup();

		const region = screen.getByRole('region', { name: 'Conversation' });
		const log = within(region).getByRole('log');
		expect(within(log).getByText('Run the tests')).toBeInTheDocument();
		expect(within(log).getByText('green').tagName).toBe('STRONG');
	});

	it('shows original downloads, escaped excerpts and media from both roles', async () => {
		const { container } = setup({
			messages: [
				{
					id: '1',
					role: 'user',
					parts: [
						{
							type: 'file',
							url: '/memo.txt',
							filename: 'memo.txt',
							mediaType: 'text/plain',
							size: 2048,
							previewText: '<b>Review</b>'
						}
					]
				},
				{
					id: '2',
					role: 'assistant',
					parts: [
						{
							type: 'file',
							url: '/notes.pdf',
							thumbnailUrl: '/page.png',
							filename: 'notes.pdf',
							mediaType: 'application/pdf'
						},
						{ type: 'file', url: '/clip.mp4', mediaType: 'video/mp4' },
						{ type: 'file', url: '/audio.mp3', mediaType: 'audio/mpeg' }
					]
				}
			]
		});
		expect(screen.getByText('TXT · 2.0 KB')).toBeInTheDocument();
		expect(screen.getByText('<b>Review</b>')).toBeInTheDocument();
		expect(screen.getByRole('link', { name: /notes\.pdf/ })).toHaveAttribute('href', '/notes.pdf');
		expect(container.querySelector('video[controls]')).toHaveAttribute('src', '/clip.mp4');
		expect(container.querySelector('audio[controls]')).toHaveAttribute('src', '/audio.mp3');
		const thumbnail = screen.getByRole('img', { name: 'notes.pdf' });
		expect(thumbnail).toHaveAttribute('src', '/page.png');
		await fireEvent.error(thumbnail);
		expect(screen.queryByRole('button', { name: 'Preview notes.pdf' })).toBeNull();
		expect(screen.getByRole('link', { name: /notes\.pdf/ })).toBeInTheDocument();
	});

	it('renders model output as text, never as markup', () => {
		const { container } = setup();

		expect(container.querySelector('script')).toBeNull();
		expect(screen.getByText(/<script>alert\(1\)<\/script>/)).toBeInTheDocument();
	});

	it('titles reasoning and tool steps by their state', () => {
		setup();

		expect(screen.getByRole('button', { name: 'Thought' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Ran run_tests' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Failed to run deploy' })).toBeInTheDocument();
	});

	it('reveals tool input and output when a step is expanded', async () => {
		setup();

		const trigger = screen.getByRole('button', { name: 'Ran run_tests' });
		expect(trigger).toHaveAttribute('aria-expanded', 'false');
		await fireEvent.click(trigger);
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		expect(await screen.findByText('6 passed')).toBeInTheDocument();
	});

	it('lists sources as external links', () => {
		setup();

		const link = screen.getByRole('link', { name: 'Docs' });
		expect(link).toHaveAttribute('href', 'https://ui.kleri.org/docs');
		expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
	});

	it('sends on Enter, keeps Shift+Enter for new lines, and clears the draft', async () => {
		const { onSubmit } = setup();
		const textarea = screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement;

		await fireEvent.input(textarea, { target: { value: 'Hello' } });
		await fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
		expect(onSubmit).not.toHaveBeenCalled();

		await fireEvent.keyDown(textarea, { key: 'Enter' });
		expect(onSubmit).toHaveBeenCalledWith({ text: 'Hello', files: [] });
		expect(textarea.value).toBe('');
	});

	it('keeps Send disabled until there is text', async () => {
		setup();
		const send = screen.getByRole('button', { name: 'Send' });

		expect(send).toBeDisabled();
		await fireEvent.input(screen.getByRole('textbox', { name: 'Message' }), {
			target: { value: '  ' }
		});
		expect(send).toBeDisabled();
		await fireEvent.input(screen.getByRole('textbox', { name: 'Message' }), {
			target: { value: 'Hi' }
		});
		expect(send).toBeEnabled();
	});

	it('turns Send into Stop while streaming and marks the log busy', async () => {
		const onStop = vi.fn();
		setup({ status: 'streaming', onStop });

		expect(screen.getByRole('log')).toHaveAttribute('aria-busy', 'true');
		await fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }));
		expect(onStop).toHaveBeenCalledOnce();
	});

	it('shows a thinking row while waiting for the first token', () => {
		setup({ messages: [conversation[0]], status: 'submitted' });

		expect(screen.getByText('Thinking…')).toBeInTheDocument();
	});

	it('offers Retry on the last reply and in the error banner', async () => {
		const onRetry = vi.fn();
		setup({ status: 'error', error: 'Rate limited', onRetry });

		expect(screen.getByRole('alert')).toHaveTextContent('Rate limited');
		await fireEvent.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Retry' }));
		expect(onRetry).toHaveBeenCalledWith('a1');
	});

	it('resets from the header and translates labels', async () => {
		const onReset = vi.fn();
		setup({ title: 'Thread', onReset, labels: { reset: 'Neu starten', send: 'Senden' } });

		expect(screen.getByRole('heading', { name: 'Thread' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Senden' })).toBeInTheDocument();
		await fireEvent.click(screen.getByRole('button', { name: 'Neu starten' }));
		expect(onReset).toHaveBeenCalledOnce();
	});
});
