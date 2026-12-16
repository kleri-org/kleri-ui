<!--
@component
The frame of a conversation. Owns the scroll state shared by `Viewport`,
`Content`, `Item` and `Button`. It fills its parent, so give the parent a
height.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import { MessageScrollerState, setMessageScroller } from './state.svelte.js';

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		/** Follow streamed content while the reader is at the end. @default true */
		autoScroll?: boolean;
	};

	let {
		ref = $bindable(null),
		autoScroll = true,
		class: className,
		children,
		...restProps
	}: Props = $props();

	const scrollState = new MessageScrollerState(() => autoScroll);
	setMessageScroller(scrollState);

	/** Scrolls to the newest message and resumes following. Call via `bind:this`. */
	export function scrollToEnd(behavior: ScrollBehavior = 'smooth') {
		scrollState.scrollToEnd(behavior);
	}

	/** Scrolls to the start of the thread. */
	export function scrollToStart(behavior: ScrollBehavior = 'smooth') {
		scrollState.scrollToStart(behavior);
	}

	/** Scrolls a message into view by its `messageId`; false when it isn't rendered. */
	export function scrollToMessage(id: string, behavior: ScrollBehavior = 'smooth'): boolean {
		return scrollState.scrollToMessage(id, behavior);
	}

	$effect(() => {
		const frame = requestAnimationFrame(() => (scrollState.ready = true));
		return () => {
			cancelAnimationFrame(frame);
			scrollState.destroy();
		};
	});
</script>

<div
	bind:this={ref}
	data-slot="message-scroller"
	class={cn('relative flex min-h-0 flex-1 flex-col', className)}
	{...restProps}
>
	{@render children?.()}
</div>
