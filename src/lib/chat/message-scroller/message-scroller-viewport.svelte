<!--
@component
The scrolling element of a conversation: a labelled, keyboard-focusable
region that opens scrolled to the newest message.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import { getMessageScroller } from './state.svelte.js';

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		/** Accessible name of the region. @default 'Conversation' */
		label?: string;
	};

	let {
		ref = $bindable(null),
		label = 'Conversation',
		class: className,
		children,
		...restProps
	}: Props = $props();

	const scroller = getMessageScroller();

	$effect(() => {
		const el = ref;
		if (!el) return;
		scroller.viewport = el;
		el.scrollTop = el.scrollHeight;

		// The viewport itself resizing (window, keyboard, composer growing) keeps the end
		// pinned too; content growth is observed by `Content`.
		const observer = new ResizeObserver(scroller.handleResize);
		observer.observe(el);
		return () => {
			observer.disconnect();
			if (scroller.viewport === el) scroller.viewport = null;
		};
	});
</script>

<!-- A scrollable region must be reachable by keyboard so it can be scrolled
     without a pointer (WCAG 2.1.1, axe `scrollable-region-focusable`). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	bind:this={ref}
	data-slot="message-scroller-viewport"
	role="region"
	aria-label={label}
	tabindex="0"
	onscroll={scroller.handleScroll}
	class={cn(
		'kleri-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
