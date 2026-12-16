<!--
@component
The steps an agent took for a reply: reasoning and tool calls, one line each.
-->
<script lang="ts">
	import type { HTMLOlAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLOlAttributes, HTMLOListElement> = $props();
</script>

<ol
	bind:this={ref}
	data-slot="trace"
	class={cn('flex w-full min-w-0 flex-col gap-1 text-sm', className)}
	{...restProps}
>
	{@render children?.()}
</ol>
