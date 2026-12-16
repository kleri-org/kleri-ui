<!--
@component
A compact icon-only button with a Space Mono tooltip, shared by every chat
part (message actions, prompt toolbar, reset). `label` is both its accessible
name and the tooltip text, so an icon is never left unnamed.
-->
<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { mergeProps } from 'bits-ui';
	import KleriTooltip from '#lib/tooltip/KleriTooltip.svelte';
	import { cn, type WithElementRef } from '#lib/utils.js';

	type Props = WithElementRef<HTMLButtonAttributes, HTMLButtonElement> & {
		/** Accessible name and tooltip text. */
		label: string;
		/** Show `label` as a tooltip on hover and focus. @default true */
		tooltip?: boolean;
		/** Toggle state, exposed as `aria-pressed`. Leave undefined for plain buttons. */
		pressed?: boolean;
		variant?: 'ghost' | 'outline';
		size?: 'sm' | 'md';
		tooltipSide?: 'top' | 'right' | 'bottom' | 'left';
	};

	let {
		ref = $bindable(null),
		label,
		tooltip = true,
		pressed,
		variant = 'ghost',
		size = 'sm',
		tooltipSide = 'top',
		type = 'button',
		class: className,
		children,
		...restProps
	}: Props = $props();

	const buttonClass = $derived(
		cn(
			'kleri-hit inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors select-none',
			'hover:bg-accent/45 hover:text-foreground dark:hover:bg-accent/35',
			'aria-pressed:text-brand disabled:pointer-events-none disabled:opacity-50',
			'[&_svg]:pointer-events-none [&_svg]:shrink-0',
			size === 'sm' ? 'size-8 [&_svg]:size-4' : 'size-9 [&_svg]:size-[18px]',
			variant === 'outline' && 'border border-border bg-transparent',
			className
		)
	);
</script>

{#snippet button(extra: Record<string, unknown>)}
	<button
		bind:this={ref}
		data-slot="chat-icon-button"
		{...mergeProps(extra, restProps, {
			type,
			class: buttonClass,
			'aria-label': label,
			'aria-pressed': pressed
		})}
	>
		{@render children?.()}
	</button>
{/snippet}

{#if tooltip}
	<KleriTooltip side={tooltipSide} sideOffset={6} delayDuration={300}>
		{#snippet trigger(triggerProps)}
			{@render button(triggerProps)}
		{/snippet}
		<p>{label}</p>
	</KleriTooltip>
{:else}
	{@render button({})}
{/if}
