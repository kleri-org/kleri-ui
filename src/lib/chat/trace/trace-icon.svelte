<!--
@component
The status mark of a step: a spinner while running, a teal check when done,
an Ember cross on error. Pass `icon` to show your own instead while done.
-->
<script lang="ts">
	import type { Component } from 'svelte';
	import type { ClassValue } from 'clsx';
	import { CircleCheck, CircleX, LoaderCircle } from '@lucide/svelte';
	import { cn } from '#lib/utils.js';
	import { getTraceLineOptional, type TraceStatus } from './context.js';

	type Props = {
		/** Overrides the line's status. */
		status?: TraceStatus;
		/** Icon for the done state, e.g. a tool's own icon. */
		icon?: Component;
		class?: ClassValue;
	};

	let { status: statusProp, icon, class: className }: Props = $props();

	const line = getTraceLineOptional();
	const status = $derived(statusProp ?? line?.status ?? 'done');
</script>

{#if status === 'running'}
	<LoaderCircle
		aria-hidden="true"
		class={cn('size-4 shrink-0 text-brand motion-safe:animate-spin', className)}
	/>
{:else if status === 'error'}
	<CircleX aria-hidden="true" class={cn('size-4 shrink-0 text-destructive', className)} />
{:else if icon}
	{@const Icon = icon}
	<Icon aria-hidden="true" class={cn('size-4 shrink-0 text-brand', className)} />
{:else}
	<CircleCheck aria-hidden="true" class={cn('size-4 shrink-0 text-brand', className)} />
{/if}
