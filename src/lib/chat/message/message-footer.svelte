<!--
@component
The action row under a turn (copy, retry, feedback). On pointer devices it
stays faint until the turn is hovered or focused; on touch it is always shown.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		/** Keep the actions fully visible instead of revealing them on hover. @default false */
		persistent?: boolean;
	};

	let {
		ref = $bindable(null),
		persistent = false,
		class: className,
		children,
		...restProps
	}: Props = $props();
</script>

<div
	bind:this={ref}
	data-slot="message-footer"
	class={cn(
		'-mx-1 flex items-center gap-0.5 transition-opacity group-data-[align=end]/message:flex-row-reverse',
		!persistent &&
			'pointer-fine:opacity-0 pointer-fine:group-focus-within/message:opacity-100 pointer-fine:group-hover/message:opacity-100',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
