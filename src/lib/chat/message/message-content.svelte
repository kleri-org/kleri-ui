<!--
@component
The body of a turn: bubbles, markdown, traces, attachments.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="message-content"
	class={cn(
		'flex w-full min-w-0 flex-col gap-2 group-data-[align=end]/message:items-end',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
