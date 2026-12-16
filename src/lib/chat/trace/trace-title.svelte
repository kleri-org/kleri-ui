<!--
@component
The label of a step. Shimmers in teal while its line is running.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import { getTraceLineOptional } from './context.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLSpanElement>, HTMLSpanElement> = $props();

	const line = getTraceLineOptional();
	const running = $derived(line?.status === 'running');
</script>

<span
	bind:this={ref}
	data-slot="trace-title"
	class={cn(
		'min-w-0 truncate text-left',
		running ? 'kleri-shimmer' : line?.status === 'error' ? 'text-destructive' : '',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</span>
