/**
 * The message model the chat components render. It mirrors the AI SDK's
 * `UIMessage` shape (`id`, `role`, `parts`), so `chat.messages` from
 * `@ai-sdk/svelte` can be passed straight in, without making the SDK a
 * dependency. Any other source works too: build the same plain objects.
 */

/** Lifecycle of the current request, as the AI SDK's `Chat#status` reports it. */
export type ChatStatus = 'ready' | 'submitted' | 'streaming' | 'error';

export type ChatRole = 'user' | 'assistant' | 'system';

/** Whether a streamed part is still growing. */
export type ChatPartState = 'streaming' | 'done';

export interface ChatTextPart {
	type: 'text';
	text: string;
	state?: ChatPartState;
}

export interface ChatReasoningPart {
	type: 'reasoning';
	text: string;
	state?: ChatPartState;
}

export type ChatToolState =
	'input-streaming' | 'input-available' | 'output-available' | 'output-error';

/** A tool call. Typed tools use `tool-<name>`; untyped ones `dynamic-tool` plus `toolName`. */
export interface ChatToolPart {
	type: `tool-${string}` | 'dynamic-tool';
	toolCallId: string;
	toolName?: string;
	state: ChatToolState;
	input?: unknown;
	output?: unknown;
	errorText?: string;
	/** Display name, used instead of the tool name in trace titles. */
	title?: string;
}

export interface ChatFilePart {
	type: 'file';
	mediaType: string;
	url: string;
	filename?: string;
	/** File size in bytes, when known. */
	size?: number;
	/** Plain text to show inline and in the expanded preview. */
	previewText?: string;
	/** An image of the file, for example the first page of a PDF. */
	thumbnailUrl?: string;
}

export interface ChatSourceUrlPart {
	type: 'source-url';
	sourceId: string;
	url: string;
	title?: string;
}

/** Parts the chat knows how to draw. */
export type ChatKnownPart =
	ChatTextPart | ChatReasoningPart | ChatToolPart | ChatFilePart | ChatSourceUrlPart;

/** Any part. Unknown types (`step-start`, `data-*`…) are skipped unless a `part` snippet draws them. */
export interface ChatPartLike {
	type: string;
}

export interface ChatMessage {
	id: string;
	role: ChatRole;
	parts: readonly ChatPartLike[];
}

/** What a prompt input hands to `onSubmit`. */
export interface ChatSubmitMessage {
	text: string;
	files: File[];
}

export function isTextPart(part: ChatPartLike): part is ChatTextPart {
	return part.type === 'text';
}

export function isReasoningPart(part: ChatPartLike): part is ChatReasoningPart {
	return part.type === 'reasoning';
}

export function isToolPart(part: ChatPartLike): part is ChatToolPart {
	return part.type === 'dynamic-tool' || part.type.startsWith('tool-');
}

export function isFilePart(part: ChatPartLike): part is ChatFilePart {
	return part.type === 'file';
}

export function isSourceUrlPart(part: ChatPartLike): part is ChatSourceUrlPart {
	return part.type === 'source-url';
}

/** The tool's display name: its `title`, `toolName`, or the suffix of `tool-<name>`. */
export function getToolName(part: ChatToolPart): string {
	if (part.title) return part.title;
	if (part.toolName) return part.toolName;
	return part.type === 'dynamic-tool' ? 'tool' : part.type.slice('tool-'.length);
}

/** Every text part of a message, joined by blank lines. */
export function getMessageText(message: ChatMessage): string {
	return message.parts
		.filter(isTextPart)
		.map((part) => part.text)
		.join('\n\n');
}

/** True while the request is in flight (sent, or streaming its reply). */
export function isChatBusy(status: ChatStatus): boolean {
	return status === 'submitted' || status === 'streaming';
}

/** Tool input or output as text for a code block: strings verbatim, the rest as JSON. */
export function formatToolValue(value: unknown): string {
	if (value === undefined) return '';
	if (typeof value === 'string') return value;
	try {
		return JSON.stringify(value, null, 2) ?? String(value);
	} catch {
		return String(value);
	}
}
