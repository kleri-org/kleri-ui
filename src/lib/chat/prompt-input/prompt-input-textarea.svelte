<!--
@component
The composer's text field. Grows with its content up to `maxHeight`, sends on
Enter (never mid-IME composition) and inserts a newline on Shift+Enter.
-->
<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import { FIELD_CONTROL } from '../../input/field.js';
	import { getPromptInput } from './context.js';

	type Props = Omit<HTMLTextareaAttributes, 'value'> & {
		/** Accessible name. @default 'Message' */
		label?: string;
		/** Largest height in px before the field scrolls. @default 200 */
		maxHeight?: number;
	};

	let {
		label = 'Message',
		placeholder = 'Ask anything…',
		maxHeight = 200,
		rows = 1,
		class: className,
		onkeydown,
		onpaste,
		...restProps
	}: Props = $props();

	const prompt = getPromptInput();
	let el = $state<HTMLTextAreaElement | null>(null);

	$effect(() => {
		prompt.textarea = el;
		return () => {
			if (prompt.textarea === el) prompt.textarea = null;
		};
	});

	// Auto-grow: measure the content after every change of the draft.
	$effect(() => {
		void prompt.value;
		if (!el) return;
		el.style.height = 'auto';
		el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
		el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
	});
</script>

<textarea
	bind:this={el}
	bind:value={prompt.value}
	data-slot="prompt-input-textarea"
	aria-label={label}
	{placeholder}
	{rows}
	disabled={prompt.disabled}
	enterkeyhint="send"
	onkeydown={(event) => {
		onkeydown?.(event);
		if (event.defaultPrevented) return;
		if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) {
			return;
		}
		event.preventDefault();
		prompt.submit();
	}}
	onpaste={(event) => {
		onpaste?.(event);
		const pasted = event.clipboardData?.files;
		if (pasted && pasted.length > 0 && prompt.allowFiles) {
			event.preventDefault();
			prompt.addFiles(pasted);
		}
	}}
	class={cn(
		FIELD_CONTROL,
		'block kleri-scrollbar min-h-14 w-full resize-none px-4 pt-3.5 pb-1 text-sm leading-relaxed',
		className
	)}
	{...restProps}></textarea>
