<script lang="ts">
	import {
		FileArchive,
		FileCode,
		FileImage,
		FileMusic,
		FilePlay,
		FileSpreadsheet,
		FileText
	} from '@lucide/svelte';
	import { formatFileSize } from './format.js';
	import { cn } from '#lib/utils.js';

	let {
		name,
		mediaType,
		size,
		thumbnail,
		compact = false
	}: {
		name: string;
		mediaType: string;
		size?: number;
		thumbnail?: string;
		compact?: boolean;
	} = $props();

	const extension = $derived(name.match(/\.([a-z\d]{1,8})$/i)?.[1].toUpperCase());
	const subtype = $derived(mediaType.split(';')[0].split('/')[1]);
	const format = $derived(
		extension || (subtype && subtype.length <= 10 ? subtype.toUpperCase() : mediaType)
	);
	const metadata = $derived(
		[format !== name && format, size !== undefined && formatFileSize(size)]
			.filter(Boolean)
			.join(' · ')
	);
	const Icon = $derived.by(() => {
		if (mediaType.startsWith('image/')) return FileImage;
		if (mediaType.startsWith('audio/')) return FileMusic;
		if (mediaType.startsWith('video/')) return FilePlay;
		if (/spreadsheet|excel|csv/i.test(mediaType) || /^(CSV|XLSX?|ODS)$/.test(format))
			return FileSpreadsheet;
		if (/zip|compressed|archive/i.test(mediaType) || /^(RAR|TAR|GZ|7Z)$/.test(format))
			return FileArchive;
		if (/^(JS|TS|HTML|CSS|JSON|XML|PY|RS|SVELTE)$/.test(format)) return FileCode;
		return FileText;
	});
</script>

<span
	class="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand/10 text-brand"
>
	<Icon class="size-5" aria-hidden="true" />
	{#if thumbnail}
		<img
			src={thumbnail}
			alt=""
			class="absolute inset-0 size-full bg-card object-cover"
			onerror={(event) => event.currentTarget.setAttribute('hidden', '')}
		/>
	{/if}
</span>
<span class="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
	<bdi class={cn('truncate font-medium', compact ? 'text-xs' : 'text-sm')} title={name}>{name}</bdi>
	{#if metadata}
		<span class="truncate font-spacemono text-[11px] leading-4 text-muted-foreground"
			>{metadata}</span
		>
	{/if}
</span>
