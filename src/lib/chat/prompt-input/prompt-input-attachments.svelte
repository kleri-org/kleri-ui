<!--
@component
The files attached to the draft, as removable chips above the textarea.
Images show a thumbnail. Renders nothing when there are no files.
-->
<script lang="ts">
	import { FileText, X } from '@lucide/svelte';
	import type { ClassValue } from 'clsx';
	import { untrack } from 'svelte';
	import { cn } from '#lib/utils.js';
	import { getPromptInput } from './context.js';
	import { formatFileSize } from '../format.js';

	type Props = {
		removeLabel?: (name: string) => string;
		class?: ClassValue;
	};

	let { removeLabel = (name) => `Remove ${name}`, class: className }: Props = $props();

	const prompt = getPromptInput();

	// One object URL per image, revoked when the file leaves the draft.
	let urls = $state.raw(new Map<File, string>());

	$effect(() => {
		const current = untrack(() => urls);
		const next = new Map<File, string>();
		for (const file of prompt.files) {
			if (!file.type.startsWith('image/')) continue;
			next.set(file, current.get(file) ?? URL.createObjectURL(file));
		}
		for (const [file, url] of current) {
			if (!next.has(file)) URL.revokeObjectURL(url);
		}
		urls = next;
	});

	$effect(() => () => {
		for (const url of untrack(() => urls).values()) URL.revokeObjectURL(url);
	});
</script>

{#if prompt.files.length > 0}
	<ul data-slot="prompt-input-attachments" class={cn('flex flex-wrap gap-2 px-3 pt-3', className)}>
		{#each prompt.files as file, index (file)}
			<li
				class="flex h-11 max-w-56 min-w-0 items-center gap-2 rounded-lg border border-border/60 bg-background/60 py-1 pr-1 pl-1"
			>
				{#if urls.get(file)}
					<img src={urls.get(file)} alt="" class="size-9 shrink-0 rounded-md object-cover" />
				{:else}
					<span
						class="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted/60 text-muted-foreground"
					>
						<FileText class="size-4" aria-hidden="true" />
					</span>
				{/if}
				<span class="flex min-w-0 flex-col leading-tight">
					<span class="truncate text-xs font-medium text-foreground">{file.name}</span>
					<span class="font-spacemono text-[10px] text-muted-foreground">
						{formatFileSize(file.size)}
					</span>
				</span>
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
