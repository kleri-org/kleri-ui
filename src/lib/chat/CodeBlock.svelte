<!--
@component
A code panel on the Kleri code surface, with a Space Mono language label and a
copy button. Used for fenced code in replies and for tool input and output.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { Check, Copy } from '@lucide/svelte';
	import { cn } from '#lib/utils.js';
	import IconButton from './IconButton.svelte';
	import { copyToClipboard } from './clipboard.js';

	type Props = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
		code: string;
		/** Language name shown in the header, e.g. `ts`. */
		language?: string;
		/** Wrap long lines instead of scrolling horizontally. @default false */
		wrap?: boolean;
		size?: 'sm' | 'md';
		/** Show the copy button. @default true */
		copyable?: boolean;
		copyLabel?: string;
		copiedLabel?: string;
		/** Classes for the scrolling `<pre>`, e.g. `max-h-64`. */
		contentClass?: string;
	};

	let {
		code,
		language = '',
		wrap = false,
		size = 'md',
		copyable = true,
		copyLabel = 'Copy code',
		copiedLabel = 'Copied',
		contentClass,
		class: className,
		...restProps
	}: Props = $props();

	let copied = $state(false);
	let resetTimer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		if (!(await copyToClipboard(code))) return;
		copied = true;
		clearTimeout(resetTimer);
		resetTimer = setTimeout(() => (copied = false), 2000);
	}

	$effect(() => () => clearTimeout(resetTimer));
</script>

<div
	data-slot="code-block"
	class={cn(
		'group/code relative min-w-0 overflow-hidden rounded-kleri border border-border/50 bg-(--color-kleri-code-bg) text-(--color-kleri-code-foreground)',
		className
	)}
	{...restProps}
>
	{#if language || copyable}
		<div
			class="flex h-9 items-center justify-between gap-2 border-b border-border/30 pr-1 pl-3.5 font-spacemono text-xs text-muted-foreground"
		>
			<span class="truncate">{language}</span>
			{#if copyable}
				<IconButton label={copied ? copiedLabel : copyLabel} onclick={copy} tooltipSide="left">
					{#if copied}
						<Check class="text-brand" />
					{:else}
						<Copy />
					{/if}
				</IconButton>
			{/if}
		</div>
	{/if}
	<pre
		class={cn(
			'kleri-scrollbar overflow-auto font-spacemono leading-relaxed',
			size === 'sm' ? 'px-3 py-2 text-xs' : 'px-3.5 py-3 text-[13px]',
			wrap ? 'break-words whitespace-pre-wrap' : 'whitespace-pre',
			contentClass
		)}><code>{code}</code></pre>
	<span class="sr-only" aria-live="polite">{copied ? copiedLabel : ''}</span>
</div>
