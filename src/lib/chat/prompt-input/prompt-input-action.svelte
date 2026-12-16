<!--
@component
An icon button for the composer toolbar. `label` names it and becomes its tooltip.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import IconButton from '../IconButton.svelte';

	let { ref = $bindable(null), ...restProps }: ComponentProps<typeof IconButton> = $props();
</script>

<IconButton bind:ref data-slot="prompt-input-action" {...restProps} />
