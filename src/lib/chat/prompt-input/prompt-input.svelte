<!--
@component
The message composer. A `<form>` drawn as a Kleri field shell (hairline
outline, animated teal ring on focus) that holds the textarea, attachments
and a toolbar. Enter sends, Shift+Enter starts a new line; files can be
attached, dropped or pasted when `allowFiles` is on.
-->
<script lang="ts">
	import type { HTMLFormAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import { isChatBusy, type ChatStatus, type ChatSubmitMessage } from '../types.js';
	import { setPromptInput } from './context.js';

	type Props = WithElementRef<Omit<HTMLFormAttributes, 'onsubmit'>, HTMLFormElement> & {
		/** Draft text. Bindable. */
		value?: string;
		/** Attached files. Bindable. */
		files?: File[];
		/** Request status: the submit button turns into Stop while busy. */
		status?: ChatStatus;
		disabled?: boolean;
		/** Accept dropped and pasted files. @default false */
		allowFiles?: boolean;
		/** `accept` filter for attached files, e.g. `image/*,.pdf`. */
		accept?: string;
		/** Allow more than one file. @default true */
		multiple?: boolean;
		/** Keep the draft after sending instead of clearing it. @default false */
		keepDraft?: boolean;
		/** Called with the trimmed text and files when the user sends. */
		onSubmit?: (message: ChatSubmitMessage) => void;
		/** Called when the user stops a request in flight. Enables the Stop button. */
		onStop?: () => void;
	};

	let {
		ref = $bindable(null),
		value = $bindable(''),
		files = $bindable([]),
		status = 'ready',
		disabled = false,
		allowFiles = false,
		accept,
		multiple = true,
		keepDraft = false,
		onSubmit,
		onStop,
		class: className,
		children,
		...restProps
	}: Props = $props();

	let textarea = $state<HTMLTextAreaElement | null>(null);
	let dragging = $state(false);

	const busy = $derived(isChatBusy(status));
	const canSubmit = $derived(
		!disabled && !busy && (value.trim() !== '' || (allowFiles && files.length > 0))
	);

	function matchesAccept(file: File): boolean {
		if (!accept) return true;
		return accept.split(',').some((rule) => {
			const pattern = rule.trim().toLowerCase();
			if (!pattern) return false;
			if (pattern.startsWith('.')) return file.name.toLowerCase().endsWith(pattern);
			if (pattern.endsWith('/*')) return file.type.startsWith(pattern.slice(0, -1));
			return file.type === pattern;
		});
	}

	function addFiles(list: Iterable<File>) {
		const accepted = [...list].filter(matchesAccept);
		if (accepted.length === 0) return;
		files = multiple ? [...files, ...accepted] : [accepted[0]];
	}

	function submit() {
		if (!canSubmit) return;
		const message = { text: value.trim(), files: allowFiles ? [...files] : [] };
		if (!keepDraft) {
			value = '';
			files = [];
		}
		onSubmit?.(message);
		textarea?.focus();
	}

	setPromptInput({
		get value() {
			return value;
		},
		set value(next) {
			value = next;
		},
		get files() {
			return files;
		},
		set files(next) {
			files = next;
		},
		get status() {
			return status;
		},
		get disabled() {
			return disabled;
		},
		get busy() {
			return busy;
		},
		get canSubmit() {
			return canSubmit;
		},
		get canStop() {
			return busy && onStop !== undefined;
		},
		get allowFiles() {
			return allowFiles;
		},
		get accept() {
			return accept;
		},
		get multiple() {
			return multiple;
		},
		get textarea() {
			return textarea;
		},
		set textarea(el) {
			textarea = el;
		},
		submit,
		stop: () => onStop?.(),
		addFiles,
		removeFile(index) {
			files = files.filter((_, i) => i !== index);
		}
	});

	function hasFiles(event: DragEvent): boolean {
		return allowFiles && !disabled && !!event.dataTransfer?.types.includes('Files');
	}
</script>

<form
	bind:this={ref}
	data-slot="prompt-input"
	data-dragging={dragging || undefined}
	data-disabled={disabled || undefined}
	onsubmit={(event) => {
		event.preventDefault();
		submit();
	}}
	ondragover={(event) => {
		if (!hasFiles(event)) return;
		event.preventDefault();
		dragging = true;
	}}
	ondragleave={(event) => {
		if (!event.currentTarget.contains(event.relatedTarget as Node | null)) dragging = false;
	}}
	ondrop={(event) => {
		dragging = false;
		if (!hasFiles(event)) return;
		event.preventDefault();
		addFiles(event.dataTransfer?.files ?? []);
	}}
	class={cn(
		'relative flex w-full min-w-0 flex-col rounded-kleri border border-border bg-card/40 text-sm transition-colors',
		'focus-within:kleri-border dark:focus-within:kleri-border-dark',
		'data-dragging:border-dashed data-dragging:border-brand data-dragging:bg-accent/10',
		'data-disabled:cursor-not-allowed data-disabled:opacity-60',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</form>
