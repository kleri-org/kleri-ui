<!--
@component
A step with details to reveal (reasoning text, tool output). Contains a
`Trace.CollapsibleTrigger` and a `Trace.CollapsibleContent`.
-->
<script lang="ts">
	import { Collapsible } from 'bits-ui';
	import type { HTMLLiAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';
	import { setTraceLine, type TraceStatus } from './context.js';

	type Props = WithElementRef<HTMLLiAttributes, HTMLLIElement> & {
		status?: TraceStatus;
		/** Whether the details are shown. Bindable. */
		open?: boolean;
		onOpenChange?: (open: boolean) => void;
	};

	let {
		ref = $bindable(null),
		status = 'done',
		open = $bindable(false),
		onOpenChange,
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
	data-slot="trace-collapsible"
	data-status={status}
	class={cn('min-w-0', className)}
	{...restProps}
>
	<Collapsible.Root bind:open {onOpenChange}>
		{@render children?.()}
	</Collapsible.Root>
</li>
