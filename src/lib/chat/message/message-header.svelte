<!--
@component
Sender name, time or model above a turn, set in Space Mono.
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
	data-slot="message-header"
	class={cn(
		'flex items-center gap-2 px-1 font-spacemono text-xs text-muted-foreground group-data-[align=end]/message:flex-row-reverse',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
