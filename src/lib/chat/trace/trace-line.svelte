<!--
@component
A step that has nothing to expand. Its `status` drives `Trace.Icon` and
`Trace.Title` inside it.
-->
<script lang="ts">
	import type { HTMLLiAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import { setTraceLine, type TraceStatus } from './context.js';

	type Props = WithElementRef<HTMLLiAttributes, HTMLLIElement> & {
		status?: TraceStatus;
	};

	let {
		ref = $bindable(null),
		status = 'done',
		class: className,
		children,
		...restProps
	}: Props = $props();

	setTraceLine({
		get status() {
			return status;
		}
	});
</script>

<li
	bind:this={ref}
	data-slot="trace-line"
	data-status={status}
	class={cn('flex min-h-8 min-w-0 items-center gap-2 px-1 text-muted-foreground', className)}
	{...restProps}
>
	{@render children?.()}
</li>
