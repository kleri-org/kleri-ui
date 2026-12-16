<!--
@component
The files attached to the draft, as removable chips above the textarea.
Images show a thumbnail. Renders nothing when there are no files.
-->
<script lang="ts">
	import { X } from '@lucide/svelte';
	import type { ClassValue } from 'clsx';
	import DraftFile from './DraftFile.svelte';
	import { cn } from '#lib/utils.js';
	import { getPromptInput } from './context.js';

	type Props = {
		removeLabel?: (name: string) => string;
		class?: ClassValue;
	};

	let { removeLabel = (name) => `Remove ${name}`, class: className }: Props = $props();

	const prompt = getPromptInput();
</script>

{#if prompt.files.length > 0}
	<ul data-slot="prompt-input-attachments" class={cn('flex flex-wrap gap-2 px-3 pt-3', className)}>
		{#each prompt.files as file, index (file)}
			<li
				class="flex h-12 w-56 max-w-full min-w-0 kleri-message-in items-center gap-2 rounded-lg border border-border/60 bg-background/60 py-1 pr-1 pl-1"
			>
				<DraftFile {file} />
				<button
					type="button"
					aria-label={removeLabel(file.name)}
					onclick={() => prompt.removeFile(index)}
					class="kleri-hit ml-auto inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/45 hover:text-foreground"
				>
					<X class="size-3.5" aria-hidden="true" />
				</button>
			</li>
		{/each}
	</ul>
{/if}
