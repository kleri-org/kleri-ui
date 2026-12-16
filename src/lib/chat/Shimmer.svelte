<!--
@component
Muted text with a teal glint sweeping across it: the "working on it" label
(Thinking…, Searching…). Plain muted text under reduced motion.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';

	type Props = WithElementRef<HTMLAttributes<HTMLSpanElement>, HTMLSpanElement> & {
		/** Animate. When false the text is plain muted. @default true */
		active?: boolean;
	};

	let {
		ref = $bindable(null),
		active = true,
		class: className,
		children,
		...restProps
	}: Props = $props();
</script>

<span
	bind:this={ref}
	data-slot="shimmer"
	class={cn(active ? 'kleri-shimmer' : 'text-muted-foreground', className)}
	{...restProps}
>
	{@render children?.()}
</span>
