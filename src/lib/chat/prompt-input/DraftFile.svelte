<script lang="ts">
	import { onMount } from 'svelte';
	import FileSummary from '../FileSummary.svelte';

	let { file }: { file: File } = $props();
	let thumbnail = $state<string>();

	// The parent keys each draft entry by File, so each URL has one owner.
	onMount(() => {
		if (!file.type.startsWith('image/')) return;
		const url = URL.createObjectURL(file);
		thumbnail = url;
		return () => URL.revokeObjectURL(url);
	});
</script>

<FileSummary name={file.name} mediaType={file.type} size={file.size} {thumbnail} compact />
