<!--
@component
A compact picker for the composer toolbar: model, effort, mode. Items may be
grouped (e.g. by provider). The trigger is named "<label>: <selected>".
-->
<script lang="ts">
	import { Select } from 'bits-ui';
	import { Check, ChevronDown } from '@lucide/svelte';
	import type { Component } from 'svelte';
	import type { ClassValue } from 'clsx';
	import { cn } from '#lib/utils.js';
	import { FIELD_OPTION } from '../../input/field.js';

	export interface PromptInputSelectItem {
		value: string;
		label: string;
		/** Secondary line in the list, e.g. "Fast, everyday tasks". */
		description?: string;
		/** Heading of the group the item is listed under. */
		group?: string;
		icon?: Component;
		disabled?: boolean;
	}

	type Props = {
		items: PromptInputSelectItem[];
		/** Selected value. Bindable. */
		value?: string;
		/** What is being picked, e.g. "Model". Prefixes the trigger's accessible name. */
		label: string;
		open?: boolean;
		disabled?: boolean;
		onValueChange?: (value: string) => void;
		class?: ClassValue;
	};

	let {
		items,
		value = $bindable(''),
		label,
		open = $bindable(false),
		disabled = false,
		onValueChange,
		class: className
	}: Props = $props();

	const selected = $derived(items.find((item) => item.value === value));
	const groups = $derived.by(() => {
		const map = new Map<string, PromptInputSelectItem[]>();
		for (const item of items) {
			const key = item.group ?? '';
			map.set(key, [...(map.get(key) ?? []), item]);
		}
		return [...map];
	});
</script>

<Select.Root
	type="single"
	bind:value
	bind:open
	{disabled}
	items={items.map((item) => ({ value: item.value, label: item.label, disabled: item.disabled }))}
	onValueChange={(next) => onValueChange?.(next)}
>
	<Select.Trigger
		data-slot="prompt-input-select"
		aria-label={selected ? `${label}: ${selected.label}` : label}
		class={cn(
			'kleri-hit inline-flex h-8 max-w-48 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors',
			'hover:bg-accent/45 hover:text-foreground data-[state=open]:bg-accent/45 data-[state=open]:text-foreground dark:hover:bg-accent/35',
			'disabled:pointer-events-none disabled:opacity-50',
			className
		)}
	>
		{#if selected?.icon}
			{@const Icon = selected.icon}
			<Icon class="size-3.5 shrink-0" aria-hidden="true" />
		{/if}
		<span class="truncate">{selected?.label ?? label}</span>
		<ChevronDown class="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
	</Select.Trigger>
	<Select.Portal>
		<Select.Content
			side="top"
			align="start"
			sideOffset={8}
			class="kleri-dropdown z-50 max-h-80 min-w-56 overflow-hidden rounded-kleri border border-border/50 kleri-glass p-1 text-popover-foreground shadow-xl outline-hidden"
		>
			<Select.Viewport class="kleri-scrollbar max-h-78 overflow-y-auto p-1">
				{#each groups as [group, groupItems], g (group)}
					{#if g > 0}
						<div class="mx-2 my-1 h-px bg-border/30" role="separator"></div>
					{/if}
					<Select.Group>
						{#if group}
							<Select.GroupHeading
								class="px-3 pt-1.5 pb-1 font-spacemono text-[11px] tracking-wider text-muted-foreground uppercase"
							>
								{group}
							</Select.GroupHeading>
						{/if}
						{#each groupItems as item (item.value)}
							<Select.Item
								value={item.value}
								label={item.label}
								disabled={item.disabled}
								class={cn(FIELD_OPTION, 'py-2')}
							>
								{#snippet children({ selected: isSelected })}
									{#if item.icon}
										{@const Icon = item.icon}
										<Icon class="size-4 shrink-0" aria-hidden="true" />
									{/if}
									<span class="flex min-w-0 flex-1 flex-col">
										<span class="truncate">{item.label}</span>
										{#if item.description}
											<span class="truncate text-xs text-muted-foreground">{item.description}</span>
										{/if}
									</span>
									{#if isSelected}
										<Check
											class="size-4 shrink-0 text-brand"
											strokeWidth={2.75}
											aria-hidden="true"
										/>
									{/if}
								{/snippet}
							</Select.Item>
						{/each}
					</Select.Group>
				{/each}
			</Select.Viewport>
		</Select.Content>
	</Select.Portal>
</Select.Root>
