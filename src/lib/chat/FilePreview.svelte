<script lang="ts">
	import { Download, Maximize2, X } from '@lucide/svelte';
	import * as Dialog from '#lib/dialog/index.js';
	import { cn } from '#lib/utils.js';
	import FileSummary from './FileSummary.svelte';
	import type { ChatFilePart } from './types.js';
	import type { ChatLabels } from './labels.js';

	let {
		file,
		labels,
		outgoing = false
	}: {
		file: ChatFilePart;
		labels: Pick<ChatLabels, 'previewFile' | 'downloadFile' | 'closePreview'>;
		outgoing?: boolean;
	} = $props();

	const name = $derived(file.filename || file.mediaType || 'File');
	const url = $derived(attachmentUrl(file.url));
	const image = $derived(
		file.thumbnailUrl
			? attachmentUrl(file.thumbnailUrl)
			: file.mediaType.startsWith('image/')
				? url
				: undefined
	);
	let failed = $state<string>();
	const picture = $derived(image !== failed ? image : undefined);
	const excerpt = $derived(file.previewText?.trim());

	function attachmentUrl(value: string) {
		if (/^(?:https?:\/\/|blob:|\/(?![/\\]))/i.test(value)) return value;
		// AI SDK file parts can also contain inline file data.
		if (
			/^data:(?:image\/(?:png|jpeg|webp|gif|avif)|application\/pdf|text\/plain);base64,/i.test(
				value
			)
		)
			return value;
	}
</script>

{#snippet summary()}
	<FileSummary {name} mediaType={file.mediaType} size={file.size} />
	{#if url}
		<Download
			class="mr-1 size-4 shrink-0 text-muted-foreground group-hover/file:text-brand"
			aria-hidden="true"
		/>
	{/if}
{/snippet}

<div
	data-slot="chat-file"
	class={cn(
		'w-76 max-w-[85%] min-w-0 overflow-hidden rounded-kleri border border-border/60 bg-card text-card-foreground',
		outgoing ? 'rounded-br-md' : 'rounded-bl-md'
	)}
>
	{#if picture || excerpt}
		<Dialog.Root>
			<div
				class="relative min-h-11 overflow-hidden border-b border-border/40 bg-foreground/[0.035]"
			>
				{#if picture}
					<img
						src={picture}
						alt={name}
						loading="lazy"
						decoding="async"
						class="max-h-56 w-full object-contain"
						onerror={() => (failed = picture)}
					/>
				{:else}
					<span class="m-3 line-clamp-3 pr-6 text-xs leading-5 wrap-anywhere whitespace-pre-line"
						>{excerpt?.slice(0, 256).replace(/\n+/g, '\n')}</span
					>
				{/if}
				<Dialog.Trigger
					aria-label={labels.previewFile(name)}
					class="group/preview absolute inset-0 cursor-zoom-in focus-visible:-outline-offset-2"
				>
					<span
						class="absolute top-2 right-2 grid size-6 place-items-center rounded-md bg-card/90 text-muted-foreground transition-colors group-hover/preview:text-brand"
					>
						<Maximize2 class="size-3.5" aria-hidden="true" />
					</span>
				</Dialog.Trigger>
			</div>
			<Dialog.Portal>
				<Dialog.Overlay class="motion-reduce:animate-none!" />
			</Dialog.Portal>
			<Dialog.Content
				class="w-[calc(100%-2rem)] max-w-3xl gap-0 overflow-hidden p-0 text-foreground motion-reduce:animate-none!"
			>
				<div class="flex min-w-0 items-center gap-2 border-b border-border/50 px-4 py-3">
					<Dialog.Title class="min-w-0 flex-1 truncate text-sm">{name}</Dialog.Title>
					{#if url}
						<a
							href={url}
							download={file.filename || true}
							target="_blank"
							rel="noopener noreferrer"
							aria-label={labels.downloadFile(name)}
							class="grid size-8 place-items-center rounded-md hover:bg-muted"
						>
							<Download class="size-4" aria-hidden="true" />
						</a>
					{/if}
					<Dialog.Close
						aria-label={labels.closePreview}
						class="static grid size-8 cursor-pointer place-items-center rounded-md opacity-100 hover:bg-muted"
					>
						<X class="size-4" aria-hidden="true" />
					</Dialog.Close>
				</div>
				{#if picture}
					<img src={picture} alt={name} class="max-h-[calc(90dvh-4rem)] w-full object-contain" />
				{:else}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard access to scrolling text) -->
					<div
						role="region"
						tabindex="0"
						aria-label={name}
						class="kleri-scrollbar max-h-[calc(90dvh-4rem)] overflow-y-auto p-6 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap"
					>
						{excerpt}
					</div>
				{/if}
			</Dialog.Content>
		</Dialog.Root>
	{:else if url && file.mediaType.startsWith('audio/')}
		<audio controls preload="none" src={url} aria-label={name} class="w-full"></audio>
	{:else if url && file.mediaType.startsWith('video/')}
		<!-- svelte-ignore a11y_media_has_caption (user uploads do not include caption tracks) -->
		<video
			controls
			playsinline
			preload="metadata"
			src={url}
			aria-label={name}
			class="max-h-56 w-full"
		></video>
	{/if}
	{#if url}
		<a
			href={url}
			download={file.filename || true}
			target="_blank"
			rel="noopener noreferrer"
			title={labels.downloadFile(name)}
			class="group/file flex items-center gap-2.5 p-2.5 transition-colors hover:bg-brand/5 focus-visible:-outline-offset-2"
		>
			{@render summary()}
		</a>
	{:else}
		<div class="flex items-center gap-2.5 p-2.5">{@render summary()}</div>
	{/if}
</div>
