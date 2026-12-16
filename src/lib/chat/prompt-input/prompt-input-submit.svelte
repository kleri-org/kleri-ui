<!--
@component
Send button. While a request is in flight it becomes a Stop button when the
composer has `onStop`, or a disabled spinner when it doesn't.
-->
<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { ArrowUp, LoaderCircle, Square } from '@lucide/svelte';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import KleriTooltip from '#lib/tooltip/KleriTooltip.svelte';
	import { mergeProps } from 'bits-ui';
	import { getPromptInput } from './context.js';

	type Props = WithElementRef<HTMLButtonAttributes, HTMLButtonElement> & {
		sendLabel?: string;
		stopLabel?: string;
	};

	let {
		ref = $bindable(null),
		sendLabel = 'Send',
		stopLabel = 'Stop generating',
		class: className,
		children,
		...restProps
	}: Props = $props();

	const prompt = getPromptInput();
	const stopping = $derived(prompt.canStop);
	const label = $derived(stopping ? stopLabel : sendLabel);
</script>

{#snippet button(extra: Record<string, unknown>)}
	<button
		bind:this={ref}
		data-slot="prompt-input-submit"
		data-state={stopping ? 'stop' : prompt.busy ? 'busy' : 'send'}
		{...mergeProps(extra, restProps, {
			type: stopping ? 'button' : 'submit',
			'aria-label': label,
			disabled: stopping ? false : !prompt.canSubmit,
			onclick: (event: MouseEvent) => {
				if (!stopping) return;
				event.preventDefault();
				prompt.stop();
			},
			class: cn(
				'kleri-hit ml-auto inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-kleri-ink/80 bg-primary text-kleri-ink transition-colors',
				'hover:kleri-bg disabled:cursor-not-allowed disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground',
				'data-[state=stop]:border-border data-[state=stop]:bg-foreground data-[state=stop]:text-background',
				className
			)
		})}
	>
		{#if children}
			{@render children()}
		{:else if stopping}
			<Square class="size-3 fill-current" aria-hidden="true" />
		{:else if prompt.busy}
			<LoaderCircle class="size-4 motion-safe:animate-spin" aria-hidden="true" />
		{:else}
			<ArrowUp class="size-4" strokeWidth={2.5} aria-hidden="true" />
		{/if}
	</button>
{/snippet}

<KleriTooltip side="top" sideOffset={6} delayDuration={300}>
	{#snippet trigger(triggerProps)}
		{@render button(triggerProps)}
	{/snippet}
	<p>{label}</p>
</KleriTooltip>
