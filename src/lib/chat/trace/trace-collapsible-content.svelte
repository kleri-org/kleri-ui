<!--
@component
The revealed details of a step, indented under its icon with a hairline rule.
-->
<script lang="ts">
	import { Collapsible } from 'bits-ui';
	import { cn } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: Collapsible.ContentProps = $props();
</script>

<Collapsible.Content
	bind:ref
	data-slot="trace-collapsible-content"
	class={cn(
		'ml-[11px] overflow-hidden border-l border-border/60 pl-4 text-sm text-muted-foreground',
		'data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down motion-reduce:animate-none',
		className
	)}
	{...restProps}
>
	<div class="flex flex-col gap-2 py-1.5">
		{@render children?.()}
	</div>
</Collapsible.Content>
