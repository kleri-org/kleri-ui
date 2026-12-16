<!--
@component
Starter prompts as pill buttons, usually under the empty state. Picking one
calls `onSelect` with its text.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';

	type Props = WithElementRef<
		Omit<HTMLAttributes<HTMLUListElement>, 'children'>,
		HTMLUListElement
	> & {
		suggestions: readonly string[];
		onSelect?: (suggestion: string) => void;
		disabled?: boolean;
		/** Accessible name of the list. @default 'Suggestions' */
		label?: string;
	};

	let {
		ref = $bindable(null),
		suggestions,
		onSelect,
		disabled = false,
		label = 'Suggestions',
		class: className,
		...restProps
	}: Props = $props();
</script>

<ul
	bind:this={ref}
	data-slot="suggestions"
	aria-label={label}
	class={cn('flex flex-wrap justify-center gap-2', className)}
	{...restProps}
>
	{#each suggestions as suggestion (suggestion)}
		<li>
			<button
				type="button"
				data-slot="suggestion"
				{disabled}
				onclick={() => onSelect?.(suggestion)}
				class="kleri-hit cursor-pointer rounded-full border border-border bg-transparent px-3.5 py-1.5 text-left text-sm text-foreground transition-colors hover:border-transparent hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
			>
				{suggestion}
			</button>
		</li>
	{/each}
</ul>
