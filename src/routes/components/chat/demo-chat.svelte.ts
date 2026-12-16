import { isFilePart } from '#lib/chat/index.js';
import type {
	ChatFilePart,
	ChatKnownPart,
	ChatMessage,
	ChatReasoningPart,
	ChatStatus,
	ChatSubmitMessage,
	ChatTextPart,
	ChatToolPart
} from '#lib/chat/index.js';

export function localAttachment(file: File) {
	const part = $state<ChatFilePart>({
		type: 'file',
		mediaType: file.type || 'application/octet-stream',
		url: URL.createObjectURL(file),
		filename: file.name,
		size: file.size
	});
	if (/^text\//.test(file.type) || /\.(txt|md|json|csv)$/i.test(file.name)) {
		void file
			.slice(0, 4096)
			.text()
			.then((text) => {
				part.previewText = file.size > 4096 ? text + '…' : text;
			})
			.catch(() => {
				/* The original download remains available. */
			});
	}
	return part;
}

/**
 * A scripted stand-in for `@ai-sdk/svelte`'s `Chat`: same `messages` and
 * `status` shape, streamed locally so the demo needs no model or network.
 * The reply is picked from keywords in the prompt.
 */

type Step =
	| { kind: 'reasoning'; text: string }
	| { kind: 'tool'; name: string; input: unknown; output?: unknown; error?: string }
	| { kind: 'text'; text: string }
	| { kind: 'source'; url: string; title: string };

const BUTTON_REPLY: Step[] = [
	{
		kind: 'reasoning',
		text: 'The user wants a primary action. KleriButton already carries the Lagoon fill and gradient hover, so I should reuse it and only add the loading state.'
	},
	{
		kind: 'tool',
		name: 'search_files',
		input: { query: 'KleriButton', path: 'src/lib/button' },
		output: 'src/lib/button/KleriButton/KleriButton.svelte\nsrc/lib/button/KleriButton/index.ts'
	},
	{
		kind: 'tool',
		name: 'run_tests',
		input: { command: 'bun run test:unit -- --run --project components' },
		output: '✓ KleriButton (6 tests) 41ms\n\nTest Files  1 passed (1)\n     Tests  6 passed (6)'
	},
	{
		kind: 'text',
		text: `Here's a save button that shows success once the request resolves:

\`\`\`svelte
<script lang="ts">
	import { KleriButton } from '@kleri/ui';

	let saved = $state(false);

	async function save() {
		await fetch('/api/settings', { method: 'POST' });
		saved = true;
	}
</script>

<KleriButton onclick={save} showSuccess={saved} successMessage="Saved">
	Save changes
</KleriButton>
\`\`\`

A few notes:

- **\`showSuccess\`** swaps the label for a check and disables the button.
- It resets through \`onSuccessComplete\` after \`successTimeout\` (2 s by default).
- Everything else, like \`disabled\` or \`type\`, passes straight through to the \`<button>\`.`
	}
];

const COMPARE_REPLY: Step[] = [
	{
		kind: 'reasoning',
		text: 'Compare the three teal brand tokens by role and contrast, then say which to use for text.'
	},
	{
		kind: 'text',
		text: `The three brand teals always work together, but they play different roles:

| Token | Light theme | Dark theme | Ink contrast |
| :-- | :-- | :-- | --: |
| Deep Harbour | \`--brand\` (text, links) | gradient stop | 2.8:1 |
| Lagoon | \`--primary\` | \`--accent\` | 5.2:1 |
| Sea Glass | \`--accent\` | \`--primary\`, \`--brand\` | 10.7:1 |

For text on the page, use \`text-brand\`: it resolves to Deep Harbour on light and Sea Glass on dark, so it reads in both themes. Never put \`text-kleri-ink\` on Deep Harbour.`
	},
	{ kind: 'source', url: 'https://ui.kleri.org', title: 'Kleri UI' },
	{
		kind: 'source',
		url: 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html',
		title: 'WCAG contrast (minimum)'
	}
];

const DEPLOY_REPLY: Step[] = [
	{ kind: 'reasoning', text: 'Check the deploy target before suggesting a command.' },
	{
		kind: 'tool',
		name: 'deploy_preview',
		input: { branch: 'new-components' },
		error: 'wrangler: not authenticated. Run `wrangler login` first.'
	},
	{
		kind: 'text',
		text: "The preview deploy failed: wrangler isn't signed in on this machine. Run `wrangler login`, then `bun run deploy` again."
	}
];

const FALLBACK_REPLY: Step[] = [
	{
		kind: 'text',
		text: 'This demo only knows a few scripted turns. Try one of the suggestions, or ask about a **button**, the **brand colors**, or a **deploy**.'
	}
];

function pickReply(prompt: string): Step[] {
	const text = prompt.toLowerCase();
	if (/button|save|component/.test(text)) return BUTTON_REPLY;
	if (/colou?r|teal|brand|compare|contrast/.test(text)) return COMPARE_REPLY;
	if (/deploy|ship|release|preview/.test(text)) return DEPLOY_REPLY;
	return FALLBACK_REPLY;
}

let nextId = 0;
const id = (prefix: string) => `${prefix}-${++nextId}`;

export const DEMO_SUGGESTIONS = [
	'Add a save button with a success state',
	'Compare the brand colors',
	'Deploy a preview of this branch'
];

function initialMessages(): ChatMessage[] {
	return [];
}

export class DemoChat {
	messages = $state<ChatMessage[]>(initialMessages());
	status = $state<ChatStatus>('ready');
	error = $state<string | null>(null);

	/** Milliseconds between streamed chunks. */
	#tick: number;
	#run = 0;

	constructor(tick = 16) {
		this.#tick = tick;
	}

	send = ({ text, files }: ChatSubmitMessage) => {
		const parts: ChatKnownPart[] = files.map(localAttachment);
		if (text) parts.push({ type: 'text', text });
		this.messages.push({ id: id('user'), role: 'user', parts });
		void this.#respond(text || 'file');
	};

	stop = () => {
		this.#run++;
		this.status = 'ready';
	};

	regenerate = (messageId: string) => {
		const index = this.messages.findIndex((m) => m.id === messageId);
		if (index < 0) return;
		// Drop the reply (and anything after it) and answer the last user turn again.
		const cut = this.messages[index].role === 'assistant' ? index : index + 1;
		this.#release(this.messages.splice(cut));
		const prompt = this.messages.findLast((m) => m.role === 'user');
		const text = prompt?.parts.find((p): p is ChatTextPart => p.type === 'text')?.text ?? '';
		void this.#respond(text);
	};

	#release(messages: ChatMessage[]) {
		for (const message of messages) {
			for (const part of message.parts) {
				if (isFilePart(part)) URL.revokeObjectURL(part.url);
			}
		}
	}

	reset = () => {
		this.#release(this.messages);
		this.#run++;
		this.messages = initialMessages();
		this.status = 'ready';
		this.error = null;
	};

	async #sleep(ms: number, run: number): Promise<boolean> {
		await new Promise((resolve) => setTimeout(resolve, ms));
		return run === this.#run;
	}

	async #stream(target: { text: string }, text: string, run: number): Promise<boolean> {
		for (let i = 0; i < text.length; i += 6) {
			target.text += text.slice(i, i + 6);
			if (!(await this.#sleep(this.#tick, run))) return false;
		}
		return true;
	}

	async #respond(prompt: string) {
		const run = ++this.#run;
		this.error = null;
		this.status = 'submitted';
		if (!(await this.#sleep(500, run))) return;

		this.messages.push({ id: id('assistant'), role: 'assistant', parts: [] });
		const message = this.messages[this.messages.length - 1];
		const parts = message.parts as unknown as Array<Record<string, unknown>>;
		this.status = 'streaming';

		for (const step of pickReply(prompt)) {
			if (step.kind === 'reasoning') {
				parts.push({ type: 'reasoning', text: '', state: 'streaming' } satisfies ChatReasoningPart);
				const part = parts[parts.length - 1] as unknown as ChatReasoningPart;
				if (!(await this.#stream(part, step.text, run))) return;
				part.state = 'done';
			} else if (step.kind === 'tool') {
				parts.push({
					type: `tool-${step.name}`,
					toolCallId: id('call'),
					state: 'input-available',
					input: step.input
				} satisfies ChatToolPart);
				const part = parts[parts.length - 1] as unknown as ChatToolPart;
				if (!(await this.#sleep(900, run))) return;
				if (step.error) {
					part.state = 'output-error';
					part.errorText = step.error;
				} else {
					part.state = 'output-available';
					part.output = step.output;
				}
			} else if (step.kind === 'source') {
				parts.push({ type: 'source-url', sourceId: id('src'), url: step.url, title: step.title });
			} else {
				parts.push({ type: 'text', text: '', state: 'streaming' } satisfies ChatTextPart);
				const part = parts[parts.length - 1] as unknown as ChatTextPart;
				if (!(await this.#stream(part, step.text, run))) return;
				part.state = 'done';
			}
		}
		if (run === this.#run) this.status = 'ready';
	}
}
