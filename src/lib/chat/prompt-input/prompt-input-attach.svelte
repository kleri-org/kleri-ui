<!--
@component
Opens the file picker and adds the chosen files to the composer. Needs
`allowFiles` on `PromptInput`.
-->
<script lang="ts">
	import { Plus } from '@lucide/svelte';
	import type { ClassValue } from 'svelte/elements';
	import type { Snippet } from 'svelte';
	import IconButton from '../IconButton.svelte';
	import { getPromptInput } from './context.js';

	type Props = {
		label?: string;
		class?: ClassValue;
		/** Custom icon. */
		children?: Snippet;
	};

	let { label = 'Attach files', class: className, children }: Props = $props();

	const prompt = getPromptInput();
	let input = $state<HTMLInputElement | null>(null);
</script>

<IconButton
	data-slot="prompt-input-attach"
	{label}
	variant="outline"
	class={['rounded-full', className]}
	disabled={prompt.disabled || !prompt.allowFiles}
	onclick={() => input?.click()}
>
	{#if children}
		{@render children()}
	{:else}
		<Plus />
	{/if}
</IconButton>
<input
	bind:this={input}
	type="file"
	class="sr-only"
	tabindex="-1"
	aria-hidden="true"
	accept={prompt.accept}
	multiple={prompt.multiple}
	onchange={(event) => {
		const picked = event.currentTarget.files;
		if (picked) prompt.addFiles(picked);
		event.currentTarget.value = '';
	}}
/>
