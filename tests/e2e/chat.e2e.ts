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
		await chat.getByRole('button', { name: 'Model: Sonnet 5.5' }).click();
		await page.getByRole('option', { name: /Haiku 5\.5/ }).click();
		await expect(chat.getByRole('button', { name: 'Model: Haiku 5.5' })).toBeVisible();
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
