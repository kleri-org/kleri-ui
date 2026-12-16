<!--
@component
One turn of a conversation. `align="end"` right-aligns the user's turns; its
`Content`, `Header` and `Footer` follow the alignment.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		align?: 'start' | 'end';
		/** Animate the turn in when it mounts (rise and fade, off under reduced motion). */
		animate?: boolean;
	};

	let {
		ref = $bindable(null),
		align = 'start',
		animate = false,
		class: className,
		children,
		...restProps
	}: Props = $props();
</script>

<div
	bind:this={ref}
	data-slot="message"
	data-align={align}
	class={cn(
		'group/message flex w-full min-w-0 flex-col gap-1.5',
		align === 'end' ? 'items-end' : 'items-start',
		animate && 'kleri-message-in',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
