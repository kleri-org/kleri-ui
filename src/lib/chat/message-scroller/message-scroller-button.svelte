<!--
@component
Jump-to-latest control. Floats above the bottom edge once newer content is out
of view; at the end it fades out and leaves the tab order.
-->
<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { ArrowDown } from '@lucide/svelte';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import { getMessageScroller } from './state.svelte.js';

	type Props = WithElementRef<HTMLButtonAttributes, HTMLButtonElement> & {
		/** Accessible name. @default 'Scroll to latest message' */
		label?: string;
	};

	let {
		ref = $bindable(null),
		label = 'Scroll to latest message',
		class: className,
		children,
		onclick,
		...restProps
	}: Props = $props();

	const scroller = getMessageScroller();
	const hidden = $derived(scroller.atEnd);
</script>

<button
	bind:this={ref}
	type="button"
	data-slot="message-scroller-button"
	data-hidden={hidden || undefined}
	aria-label={label}
	aria-hidden={hidden || undefined}
	tabindex={hidden ? -1 : undefined}
	inert={hidden}
	onclick={(event) => {
		scroller.scrollToEnd('smooth');
		onclick?.(event);
	}}
	class={cn(
		'kleri-hit absolute bottom-3 left-1/2 z-10 inline-flex size-9 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-border/50 kleri-glass text-foreground shadow-lg transition-[opacity,transform,background-color] duration-200',
		'hover:bg-accent hover:text-accent-foreground',
		'data-hidden:pointer-events-none data-hidden:translate-y-2 data-hidden:opacity-0 motion-reduce:transition-opacity',
		className
	)}
	{...restProps}
>
	{#if children}
		{@render children()}
	{:else}
		<ArrowDown class="size-4" aria-hidden="true" />
	{/if}
</button>
