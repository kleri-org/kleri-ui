<!--
@component
The opening state of a conversation with no messages: an icon tile, a title
and a line of guidance. Put `Suggestions` inside as children.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { Sparkles } from '@lucide/svelte';
	import { cn, type WithElementRef } from '#lib/utils.js';

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		title?: string;
		description?: string;
		/** Icon in the tile. Defaults to Sparkles. Pass `null` for none. */
		icon?: Component | null;
	};

	let {
		ref = $bindable(null),
		title = 'What should we build?',
		description,
		icon = Sparkles,
		class: className,
		children,
		...restProps
	}: Props = $props();
</script>

<div
	bind:this={ref}
	data-slot="chat-empty"
	class={cn(
		'flex flex-1 flex-col items-center justify-center gap-5 px-6 py-10 text-center',
		className
	)}
	{...restProps}
>
	{#if icon}
		{@const Icon = icon}
		<span
			class="flex size-12 items-center justify-center rounded-kleri border border-border/50 bg-card text-brand shadow-sm"
		>
			<Icon class="size-5" aria-hidden="true" />
		</span>
	{/if}
	<div class="flex max-w-md flex-col gap-1.5">
		<h2 class="text-lg font-semibold text-balance text-foreground">{title}</h2>
		{#if description}
			<p class="text-sm text-pretty text-muted-foreground">{description}</p>
		{/if}
	</div>
	{@render children?.()}
</div>
