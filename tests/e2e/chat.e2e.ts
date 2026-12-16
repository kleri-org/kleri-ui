import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { gotoHydrated } from './helpers';

function demo(page: Page) {
	return page.locator('#kleri-chat');
}

test.describe('KleriChat demo', () => {
	test.beforeEach(async ({ page }) => {
		await gotoHydrated(page, '/components/chat');
	});

	test('a suggestion streams a reply with traces and actions', async ({ page }) => {
		const chat = demo(page);
		await chat.getByRole('button', { name: 'Add a save button with a success state' }).click();

		const log = chat.getByRole('log');
		await expect(log.getByText('Add a save button with a success state')).toBeVisible();
		await expect(log.getByRole('button', { name: 'Ran search_files' })).toBeVisible({
			timeout: 10_000
		});
		await expect(log.getByText('A few notes:')).toBeVisible({ timeout: 15_000 });
		await expect(chat.getByRole('button', { name: 'Send' })).toBeVisible();
		await expect(log.getByRole('button', { name: 'Retry' })).toBeVisible();

		// Tool steps expand to show their output.
		const step = log.getByRole('button', { name: 'Ran run_tests' });
		await step.click();
		await expect(step).toHaveAttribute('aria-expanded', 'true');
		await expect(log.getByText('6 passed (6)')).toBeVisible();
	});

	test('Enter sends, Shift+Enter adds a line, and Stop ends the reply', async ({ page }) => {
		const chat = demo(page);
		const input = chat.getByRole('textbox', { name: 'Message' });

		await input.fill('Deploy a preview');
		await input.press('Shift+Enter');
		await expect(input).toHaveValue('Deploy a preview\n');

		await input.press('Enter');
		await expect(input).toHaveValue('');
		await expect(chat.getByRole('log').getByText('Deploy a preview')).toBeVisible();

		const stop = chat.getByRole('button', { name: 'Stop generating' });
		await expect(stop).toBeVisible();
		await stop.click();
		await expect(chat.getByRole('button', { name: 'Send' })).toBeVisible();
	});

	test('a failed tool call is shown as an error step', async ({ page }) => {
		const chat = demo(page);
		await chat.getByRole('button', { name: 'Deploy a preview of this branch' }).click();

		await expect(chat.getByRole('button', { name: 'Failed to run deploy_preview' })).toBeVisible({
			timeout: 10_000
		});
	});

	test('reset returns to the empty state', async ({ page }) => {
		const chat = demo(page);
		await chat.getByRole('button', { name: 'Compare the brand colors' }).click();
		await expect(chat.getByRole('table')).toBeVisible({ timeout: 15_000 });
		await expect(chat.getByRole('link', { name: 'Kleri UI' })).toBeVisible();

		await chat.getByRole('button', { name: 'Reset conversation' }).click();
		await expect(chat.getByRole('heading', { name: 'What should we build?' })).toBeVisible();
	});

	test('the standalone composer submits on Enter', async ({ page }) => {
		const primitives = page.locator('#chat-primitives');
		const input = primitives.getByRole('textbox', { name: 'Standalone message' });
		await input.fill('Hello Kleri');
		await input.press('Enter');
		await expect(primitives.getByRole('list', { name: 'Sent' })).toContainText('Hello Kleri');
	});

	test('the model picker changes the selected model', async ({ page }) => {
		const chat = demo(page);
		await chat.getByRole('combobox', { name: 'Model: Sonnet 5.5' }).click();
		await page.getByRole('option', { name: /Haiku 5\.5/ }).click();
		await expect(chat.getByRole('combobox', { name: 'Model: Haiku 5.5' })).toBeVisible();
	});

	test('has no a11y violations, empty and mid-conversation', async ({ page }) => {
		const audit = () =>
			new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

		expect((await audit()).violations).toEqual([]);

		const chat = demo(page);
		await chat.getByRole('button', { name: 'Compare the brand colors' }).click();
		await expect(chat.getByRole('table')).toBeVisible({ timeout: 15_000 });
		await expect(chat.getByRole('button', { name: 'Send' })).toBeVisible({ timeout: 15_000 });
		expect((await audit()).violations).toEqual([]);
	});
});

test.describe('KleriDirectChat demo', () => {
	test.beforeEach(async ({ page }) => {
		await gotoHydrated(page, '/components/chat#kleri-direct-chat');
	});

	test('switching sides updates receipts and keeps drafts separate', async ({ page }) => {
		const chat = page.locator('#kleri-direct-chat');
		const input = chat.getByRole('textbox', { name: 'Message' });
		const swap = chat.getByRole('button', { name: 'Switch sides' });
		const log = chat.getByRole('log');
		await input.fill('Can we meet a little earlier?');
		await input.press('Enter');
		const turn = log.locator('[data-message-id]').filter({ hasText: 'Can we meet' });
		await expect(turn).toContainText('Delivered');
		await input.fill('My draft');
		await swap.click();
		await expect(chat.getByRole('heading', { name: 'Rohan Shah' })).toBeVisible();
		await expect(input).toHaveValue('');
		await expect(turn.locator('[data-slot=bubble]')).toHaveAttribute('data-align', 'start');
		await input.fill('Yes, 2 works.');
		await chat.getByRole('button', { name: 'Send', exact: true }).click();
		await swap.click();
		await expect(input).toHaveValue('My draft');
		await expect(turn).toContainText('Read');
		await expect(log.getByText('Yes, 2 works.')).toHaveAttribute('data-align', 'start');
	});

	test('launches once per send by keyboard or button and stays pinned after rapid sends', async ({
		page
	}) => {
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		const chat = page.locator('#kleri-direct-chat');
		const input = chat.getByRole('textbox');
		const log = chat.getByRole('log');
		const viewport = chat.getByRole('region', { name: 'Conversation' });
		await chat.evaluate((el) => {
			el.addEventListener('animationstart', (event) => {
				if (event instanceof AnimationEvent && event.animationName.endsWith('-flight')) {
					el.dataset.flights = String(Number(el.dataset.flights ?? 0) + 1);
				}
			});
		});
		await input.fill('The first message');
		await input.press('Shift+Enter');
		await expect(chat.locator('[data-slot=send-motion]')).toHaveCount(0);
		await input.press('Enter');
		await expect(chat).toHaveAttribute('data-flights', '1');
		await input.fill('And the second');
		await chat.getByRole('button', { name: 'Send', exact: true }).click();
		await expect(chat).toHaveAttribute('data-flights', '2');
		await expect(input).toBeFocused();
		await expect(log.locator('.kleri-chat-arrive')).toHaveCount(2);
		await expect(log.locator('[data-message-id]').last()).toHaveCSS(
			'animation-name',
			'kleri-chat-send'
		);
		await expect
			.poll(() => viewport.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop))
			.toBeLessThanOrEqual(1);
	});

	test('previews a local text file, returns focus and respects reduced motion', async ({
		page
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		const chat = page.locator('#kleri-direct-chat');
		const log = chat.getByRole('log');
		await expect(log.locator('.kleri-chat-arrive')).toHaveCount(0);
		await chat.locator('input[type=file]').setInputFiles({
			name: 'schedule.txt',
			mimeType: 'text/plain',
			buffer: Buffer.from('Proposed handover date')
		});
		await chat.getByRole('textbox').press('Enter');
		const preview = log.getByRole('button', { name: 'Preview schedule.txt' });
		await expect(preview).toBeVisible();
		await expect(log.locator('.kleri-chat-arrive')).toHaveCSS('animation-name', 'none');
		await expect(chat.locator('[data-slot=send-motion]')).toBeHidden();
		await preview.press('Enter');
		const dialog = page.getByRole('dialog', { name: 'schedule.txt' });
		await expect(dialog).toContainText('Proposed handover date');
		await expect(dialog.getByRole('link')).toHaveAttribute('download', 'schedule.txt');
		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
		await expect(preview).toBeFocused();
	});

	test('shares a file without text and fits long messages in both themes', async ({ page }) => {
		const chat = page.locator('#kleri-direct-chat');
		const name = 'review-'.repeat(12) + 'notes.txt';
		const picker = chat.locator('input[type=file]');
		await picker.setInputFiles({
			name,
			mimeType: 'text/plain',
			buffer: Buffer.from('Meeting notes')
		});
		await chat.getByRole('button', { name: 'Send', exact: true }).click();
		await expect(chat.getByRole('link', { name })).toHaveAttribute('href', /^blob:/);
		await chat.getByRole('switch', { name: 'Contact typing' }).click();
		await expect(chat.getByRole('status')).toContainText('Typing…');
		const input = chat.getByRole('textbox');
		await input.fill('x'.repeat(200));
		await input.press('Enter');
		const viewport = chat.getByRole('region', { name: 'Conversation' });
		await expect(viewport.getByText('x'.repeat(200))).toBeVisible();
		expect(await viewport.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
		// Wait for theme transitions before measuring text contrast.
		await page.locator('html').evaluate(async (el) => {
			el.classList.remove('dark');
			await Promise.all(
				el
					.getAnimations({ subtree: true })
					.filter((a) => a instanceof CSSTransition)
					.map((a) => a.finished.catch(() => {}))
			);
		});
		const audit = await new AxeBuilder({ page })
			.include('#kleri-direct-chat')
			.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
			.analyze();
		expect(audit.violations).toEqual([]);
	});
});
