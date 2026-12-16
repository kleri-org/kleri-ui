import { DEFAULT_CHAT_LABELS, type ChatLabels } from './labels.js';
import type { ChatFilePart } from './types.js';

export type DirectMessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

/** One message in a two-person conversation, from the current viewer's perspective. */
export interface DirectMessage {
	id: string;
	sender: 'me' | 'contact';
	/** Date, ISO timestamp or Unix milliseconds. */
	sentAt: Date | string | number;
	text?: string;
	files?: readonly ChatFilePart[];
	/** Optional receipt. Only rendered on outgoing messages. */
	status?: DirectMessageStatus;
	/** Optional receipt text specific to this message. */
	statusLabel?: string;
	/** Display the individual author for a shared conversation. */
	senderName?: string;
}

export interface DirectChatContact {
	name: string;
	avatar?: string;
	/** Header detail when presence is unknown. */
	subtitle?: string;
	/** Omit when presence is unknown. */
	online?: boolean;
}

export interface DirectChatLabels
	extends
		Pick<
			ChatLabels,
			| 'conversation'
			| 'placeholder'
			| 'messageInput'
			| 'send'
			| 'attachFiles'
			| 'removeFile'
			| 'previewFile'
			| 'downloadFile'
			| 'closePreview'
			| 'scrollToLatest'
			| 'retry'
		>,
		Record<DirectMessageStatus, string> {
	you: string;
	online: string;
	offline: string;
	typing: string;
	empty: (name: string) => string;
}

export const DEFAULT_DIRECT_CHAT_LABELS: DirectChatLabels = {
	conversation: DEFAULT_CHAT_LABELS.conversation,
	placeholder: 'Write a message…',
	messageInput: DEFAULT_CHAT_LABELS.messageInput,
	send: DEFAULT_CHAT_LABELS.send,
	attachFiles: DEFAULT_CHAT_LABELS.attachFiles,
	removeFile: DEFAULT_CHAT_LABELS.removeFile,
	previewFile: DEFAULT_CHAT_LABELS.previewFile,
	downloadFile: DEFAULT_CHAT_LABELS.downloadFile,
	closePreview: DEFAULT_CHAT_LABELS.closePreview,
	scrollToLatest: DEFAULT_CHAT_LABELS.scrollToLatest,
	retry: DEFAULT_CHAT_LABELS.retry,
	you: 'You',
	online: 'Online',
	offline: 'Offline',
	typing: 'Typing…',
	empty: (name) => `Send your first message to ${name}.`,
	sending: 'Sending',
	sent: 'Sent',
	delivered: 'Delivered',
	read: 'Read',
	failed: 'Send failed'
};

// A new calendar day, sender or receipt starts a run. Keep failures individually retryable.
export function directMessageRows(
	messages: readonly DirectMessage[],
	locale: string,
	timeZone?: string
) {
	const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone });
	const time = new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone });
	const rows = messages.map((message) => {
		const date = new Date(message.sentAt);
		const valid = Number.isFinite(date.getTime());
		return {
			message,
			day: valid ? day.format(date) : '',
			time: valid ? time.format(date) : '',
			iso: valid ? date.toISOString() : undefined,
			ms: date.getTime(),
			status: message.sender === 'me' ? message.status : undefined
		};
	});
	return rows.map((row, i) => {
		const next = rows[i + 1];
		const grouped =
			next &&
			row.day === next.day &&
			row.message.sender === next.message.sender &&
			row.message.senderName === next.message.senderName &&
			row.message.statusLabel === next.message.statusLabel &&
			row.status === next.status &&
			row.status !== 'failed' &&
			next.ms >= row.ms &&
			next.ms - row.ms <= 5 * 60_000;
		return { ...row, showDay: row.day !== rows[i - 1]?.day, lastInRun: !grouped };
	});
}
