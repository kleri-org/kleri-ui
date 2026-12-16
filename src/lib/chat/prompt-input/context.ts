import { createContext } from 'svelte';
import type { ChatStatus } from '../types.js';

export interface PromptInputContext {
	value: string;
	files: File[];
	readonly status: ChatStatus;
	readonly disabled: boolean;
	readonly busy: boolean;
	/** There is text or a file to send and nothing is in flight. */
	readonly canSubmit: boolean;
	readonly canStop: boolean;
	readonly allowFiles: boolean;
	readonly accept: string | undefined;
	readonly multiple: boolean;
	textarea: HTMLTextAreaElement | null;
	submit(): void;
	stop(): void;
	addFiles(files: Iterable<File>): void;
	removeFile(index: number): void;
}

export const [getPromptInput, setPromptInput] = createContext<PromptInputContext>();
