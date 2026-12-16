<!--
@component
The list of turns. A `log` live region that announces added messages; pass
`aria-busy` while a reply streams so screen readers wait for the full text.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import { getMessageScroller } from './state.svelte.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();

	const scroller = getMessageScroller();

	$effect(() => {
		const el = ref;
		if (!el) return;
		// Any change in height (new rows, streamed tokens, images loading) re-pins the end.
		const observer = new ResizeObserver(scroller.handleResize);
		observer.observe(el);
		return () => observer.disconnect();
	});
</script>

<div
	bind:this={ref}
	data-slot="message-scroller-content"
	role="log"
	aria-relevant="additions"
	class={cn('flex flex-col', className)}
	{...restProps}
>
	{@render children?.()}
</div>
