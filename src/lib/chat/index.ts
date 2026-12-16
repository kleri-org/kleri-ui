// Full chat API, also available as `@kleri/ui/chat`.

// Ready-made chat
export { default as KleriChat } from './KleriChat.svelte';

export { default as KleriDirectChat } from './KleriDirectChat.svelte';
export {
	DEFAULT_DIRECT_CHAT_LABELS,
	type DirectChatContact,
	type DirectChatLabels,
	type DirectMessage,
	type DirectMessageStatus
} from './direct.js';

// Primitives (compound components, used as `<Message.Root>`, `<PromptInput.Textarea>`…)
export * as MessageScroller from './message-scroller/index.js';
export * as Message from './message/index.js';
export * as Bubble from './bubble/index.js';
export * as Trace from './trace/index.js';
export * as PromptInput from './prompt-input/index.js';
export { MessageScrollerState } from './message-scroller/index.js';
export { bubbleVariants, type BubbleVariant } from './bubble/index.js';
export type { TraceStatus } from './trace/index.js';
export type { PromptInputSelectItem, PromptInputContext } from './prompt-input/index.js';

// Standalone parts
export { default as KleriMarkdown } from './markdown/KleriMarkdown.svelte';
export { default as CodeBlock } from './CodeBlock.svelte';
export { default as ChatEmpty } from './ChatEmpty.svelte';
export { default as Suggestions } from './Suggestions.svelte';
export { default as Shimmer } from './Shimmer.svelte';

// Model, labels and helpers
export {
	formatToolValue,
	getMessageText,
	getToolName,
	isChatBusy,
	isFilePart,
	isReasoningPart,
	isSourceUrlPart,
	isTextPart,
	isToolPart,
	type ChatFilePart,
	type ChatKnownPart,
	type ChatMessage,
	type ChatPartLike,
	type ChatPartState,
	type ChatReasoningPart,
	type ChatRole,
	type ChatSourceUrlPart,
	type ChatStatus,
	type ChatSubmitMessage,
	type ChatTextPart,
	type ChatToolPart,
	type ChatToolState
} from './types.js';
export { DEFAULT_CHAT_LABELS, resolveChatLabels, type ChatLabels } from './labels.js';
export {
	parseMarkdown,
	parseInline,
	safeHref,
	type MarkdownBlock,
	type MarkdownInline,
	type MarkdownAlign
} from './markdown/parse.js';
