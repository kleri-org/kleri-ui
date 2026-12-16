<!--
@component
An icon action under a turn. `label` names it and becomes its tooltip; pass
`pressed` for toggles such as good / bad response.
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import IconButton from '../IconButton.svelte';

	let { ref = $bindable(null), ...restProps }: ComponentProps<typeof IconButton> = $props();
</script>

<IconButton bind:ref data-slot="message-action" {...restProps} />
