<!--
@component
Copies a turn's text. The icon turns into a check for two seconds and the
result is announced to screen readers.
-->
<script lang="ts">
	import { Check, Copy } from '@lucide/svelte';
	import type { ClassValue } from 'svelte/elements';
	import IconButton from '../IconButton.svelte';
	import { copyToClipboard } from '../clipboard.js';

	type Props = {
		/** Text to copy, or a function returning it at click time. */
		text: string | (() => string);
		label?: string;
		copiedLabel?: string;
		/** Called after a successful copy. */
		onCopy?: (text: string) => void;
		class?: ClassValue;
	};

	let { text, label = 'Copy', copiedLabel = 'Copied', onCopy, class: className }: Props = $props();

	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		const value = typeof text === 'function' ? text() : text;
		if (!(await copyToClipboard(value))) return;
		copied = true;
		onCopy?.(value);
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 2000);
	}

	$effect(() => () => clearTimeout(timer));
</script>

<IconButton
	data-slot="message-action"
	label={copied ? copiedLabel : label}
	onclick={copy}
	class={className}
>
	{#if copied}
		<Check class="text-brand" />
	{:else}
		<Copy />
	{/if}
</IconButton>
<span class="sr-only" aria-live="polite">{copied ? copiedLabel : ''}</span>
