<!--
@component
Wraps one turn. A `scrollAnchor` row (the user's message) brings the thread
back to the end when it is added, even if the reader had scrolled up.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { untrack } from 'svelte';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import { getMessageScroller } from './state.svelte.js';

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		/** Stable id, used by `scrollToMessage()`. */
		messageId?: string;
		/** Scroll to this row when it is added after the first render. */
		scrollAnchor?: boolean;
	};

	let {
		ref = $bindable(null),
		messageId,
		scrollAnchor = false,
		class: className,
		children,
		...restProps
	}: Props = $props();

	const scroller = getMessageScroller();

	$effect(() => {
		if (untrack(() => scrollAnchor)) scroller.anchor();
	});
</script>

<div
	bind:this={ref}
	data-slot="message-scroller-item"
	data-message-id={messageId}
	class={cn('min-w-0', className)}
	{...restProps}
>
	{@render children?.()}
</div>
