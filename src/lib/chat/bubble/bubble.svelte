<!--
@component
A chat bubble: the surface of one message. Use it inside `Message.Content`
for avatars, names and actions around it.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import { bubbleVariants, type BubbleVariant } from './variants.js';

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		variant?: BubbleVariant;
		/** Side of the sender: tightens that corner and aligns the bubble. */
		align?: 'start' | 'end';
	};

	let {
		ref = $bindable(null),
		variant = 'default',
		align = 'start',
		class: className,
		children,
		...restProps
	}: Props = $props();
</script>

<div
	bind:this={ref}
	data-slot="bubble"
	data-variant={variant}
	data-align={align}
	class={cn(bubbleVariants({ variant, align }), align === 'end' && 'self-end', className)}
	{...restProps}
>
	{@render children?.()}
</div>
