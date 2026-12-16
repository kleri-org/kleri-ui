<!--
@component
The clickable row of a collapsible step: put `Trace.Icon` and `Trace.Title`
inside. A chevron shows and turns with the open state.
-->
<script lang="ts">
	import { Collapsible } from 'bits-ui';
	import { ChevronRight } from '@lucide/svelte';
	import { cn } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: Collapsible.TriggerProps = $props();
</script>

<Collapsible.Trigger
	bind:ref
	data-slot="trace-collapsible-trigger"
	class={cn(
		'group/trigger flex min-h-8 w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg px-1 text-left text-muted-foreground transition-colors hover:text-foreground',
		className
	)}
	{...restProps}
>
	{@render children?.()}
	<ChevronRight
		aria-hidden="true"
		class="size-3.5 shrink-0 opacity-60 transition-transform group-data-[state=open]/trigger:rotate-90 motion-reduce:transition-none"
	/>
</Collapsible.Trigger>
