<!--
@component
Renders Markdown (typically a model's reply) as Kleri-styled elements. The
source is parsed into a tree and drawn element by element, never through
`{@html}`, so untrusted text cannot inject markup. Safe to re-render on every
streamed token.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';
	import CodeBlock from '../CodeBlock.svelte';
	import { parseMarkdown, type MarkdownBlock, type MarkdownInline } from './parse.js';

	type Props = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
		/** Markdown source. */
		content: string;
		copyCodeLabel?: string;
		copiedLabel?: string;
	};

	let {
		content,
		copyCodeLabel = 'Copy code',
		copiedLabel = 'Copied',
		class: className,
		...restProps
	}: Props = $props();

	const blocks = $derived(parseMarkdown(content));

	const HEADING_CLASS = {
		1: 'text-xl font-bold',
		2: 'text-lg font-bold',
		3: 'text-base font-semibold',
		4: 'text-sm font-semibold',
		5: 'text-sm font-semibold',
		6: 'text-sm font-semibold text-muted-foreground'
	} as const;

	function isExternal(href: string): boolean {
		return /^https?:\/\//i.test(href);
	}
</script>

{#snippet inlines(nodes: MarkdownInline[])}
	{#each nodes as node, i (i)}
		{#if node.type === 'text'}{node.text}{:else if node.type === 'strong'}<strong
				class="font-semibold text-foreground">{@render inlines(node.children)}</strong
			>{:else if node.type === 'em'}<em>{@render inlines(node.children)}</em
			>{:else if node.type === 'del'}<del class="text-muted-foreground"
				>{@render inlines(node.children)}</del
			>{:else if node.type === 'code'}<code
				class="rounded-md border border-border/40 bg-muted/50 px-1.5 py-0.5 font-spacemono text-[0.85em] break-words"
				>{node.text}</code
			>{:else if node.type === 'link'}<a
				href={node.href}
				target={isExternal(node.href) ? '_blank' : undefined}
				rel={isExternal(node.href) ? 'noopener noreferrer nofollow' : undefined}
				class="font-medium text-brand underline decoration-brand/40 underline-offset-2 transition-colors hover:decoration-brand"
				>{@render inlines(node.children)}</a
			>{:else if node.type === 'break'}<br />{/if}
	{/each}
{/snippet}

{#snippet blockList(list: MarkdownBlock[], tight: boolean)}
	{#each list as block, i (i)}
		{#if tight && block.type === 'paragraph'}
			{@render inlines(block.children)}
		{:else}
			{@render render(block)}
		{/if}
	{/each}
{/snippet}

{#snippet render(block: MarkdownBlock)}
	{#if block.type === 'paragraph'}
		<p>{@render inlines(block.children)}</p>
	{:else if block.type === 'heading'}
		<svelte:element
			this={`h${block.level}`}
			class={cn('mt-2 text-foreground first:mt-0', HEADING_CLASS[block.level])}
		>
			{@render inlines(block.children)}
		</svelte:element>
	{:else if block.type === 'code'}
		<CodeBlock
			code={block.code}
			language={block.lang}
			copyLabel={copyCodeLabel}
			{copiedLabel}
			aria-busy={!block.closed || undefined}
		/>
	{:else if block.type === 'list'}
		<svelte:element
			this={block.ordered ? 'ol' : 'ul'}
			start={block.ordered && block.start !== 1 ? block.start : undefined}
			class={cn(
				'flex flex-col pl-5 marker:text-muted-foreground',
				block.ordered ? 'list-decimal' : 'list-disc',
				block.tight ? 'gap-1' : 'gap-3'
			)}
		>
			{#each block.items as item, i (i)}
				<li class="pl-1 [&>ol]:mt-1 [&>p+p]:mt-3 [&>ul]:mt-1">
					{@render blockList(item, block.tight)}
				</li>
			{/each}
		</svelte:element>
	{:else if block.type === 'blockquote'}
		<blockquote class="flex flex-col gap-3 border-l-2 border-kleri-2 pl-4 text-muted-foreground">
			{@render blockList(block.children, false)}
		</blockquote>
	{:else if block.type === 'table'}
		<div class="kleri-scrollbar overflow-x-auto rounded-kleri border border-border/50">
			<table class="w-full border-collapse text-left text-sm">
				<thead class="bg-muted/40">
					<tr>
						{#each block.head as cell, c (c)}
							<th
								scope="col"
								style:text-align={block.align[c] ?? undefined}
								class="border-b border-border/50 px-3 py-2 font-semibold text-foreground"
							>
								{@render inlines(cell)}
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each block.rows as row, r (r)}
						<tr class="border-b border-border/30 last:border-b-0">
							{#each row as cell, c (c)}
								<td style:text-align={block.align[c] ?? undefined} class="px-3 py-2">
									{@render inlines(cell)}
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else if block.type === 'hr'}
		<hr class="border-border/50" />
	{/if}
{/snippet}

<div
	data-slot="markdown"
	class={cn(
		'flex min-w-0 flex-col gap-3 text-sm leading-relaxed break-words text-foreground',
		className
	)}
	{...restProps}
>
	{#each blocks as block, i (i)}
		{@render render(block)}
	{/each}
</div>
