<!--
@component
The row under the textarea: attach button, model and effort menus on the
left, `PromptInput.Submit` pushed to the right.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="prompt-input-toolbar"
	class={cn('flex min-w-0 items-center gap-1 px-2 pb-2', className)}
	{...restProps}
>
	{@render children?.()}
</div>
