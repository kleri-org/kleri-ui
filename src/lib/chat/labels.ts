/**
 * Every user-facing string the chat components render. `KleriChat` takes a
 * partial override via its `labels` prop; the primitives take the strings
 * they need as props, defaulting to these.
 */
export interface ChatLabels {
	/** Accessible name of the scrollable conversation region. */
	conversation: string;
	placeholder: string;
	/** Accessible name of the prompt textarea. */
	messageInput: string;
	send: string;
	stop: string;
	attachFiles: string;
	removeFile: (name: string) => string;
	previewFile: (name: string) => string;
	downloadFile: (name: string) => string;
	closePreview: string;
	scrollToLatest: string;
	copy: string;
	copied: string;
	copyCode: string;
	retry: string;
	reset: string;
	thinking: string;
	thought: string;
	toolRunning: (name: string) => string;
	toolDone: (name: string) => string;
	toolError: (name: string) => string;
	toolInput: string;
	toolOutput: string;
	sources: string;
	error: string;
	emptyTitle: string;
	emptyDescription: string;
	suggestions: string;
}

export const DEFAULT_CHAT_LABELS: ChatLabels = {
	conversation: 'Conversation',
	placeholder: 'Ask anything…',
	messageInput: 'Message',
	send: 'Send',
	stop: 'Stop generating',
	attachFiles: 'Attach files',
	removeFile: (name) => `Remove ${name}`,
	previewFile: (name) => `Preview ${name}`,
	downloadFile: (name) => `Download ${name}`,
	closePreview: 'Close preview',
	scrollToLatest: 'Scroll to latest message',
	copy: 'Copy',
	copied: 'Copied',
	copyCode: 'Copy code',
	retry: 'Retry',
	reset: 'Reset conversation',
	thinking: 'Thinking',
	thought: 'Thought',
	toolRunning: (name) => `Running ${name}`,
	toolDone: (name) => `Ran ${name}`,
	toolError: (name) => `Failed to run ${name}`,
	toolInput: 'Input',
	toolOutput: 'Output',
	sources: 'Sources',
	error: 'Something went wrong. Try again.',
	emptyTitle: 'What should we build?',
	emptyDescription: 'Ask a question, or start from a suggestion.',
	suggestions: 'Suggestions'
};

export function resolveChatLabels(overrides?: Partial<ChatLabels>): ChatLabels {
	return { ...DEFAULT_CHAT_LABELS, ...overrides };
}
