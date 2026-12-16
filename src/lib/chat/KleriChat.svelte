<!--
@component
A complete agent chat: header, scrolling thread, empty state with
suggestions, reasoning and tool traces, markdown replies, message actions and
a composer with Stop, attachments and a toolbar slot for model pickers.

Takes AI SDK-shaped messages (`{ id, role, parts }`), so `chat.messages` and
`chat.status` from `@ai-sdk/svelte` plug straight in. It fills its container,
so give the parent a height. Build a custom layout from the primitives in
`@kleri/ui/chat` instead when you need one.
-->
<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import type { ClassValue } from 'clsx';
	import { FileText, RotateCcw, RefreshCw, TriangleAlert, Link } from '@lucide/svelte';
	import { cn } from '#lib/utils.js';
	import * as MessageScroller from './message-scroller/index.js';
	import * as Message from './message/index.js';
	import * as Bubble from './bubble/index.js';
	import * as Trace from './trace/index.js';
	import * as PromptInput from './prompt-input/index.js';
	import KleriMarkdown from './markdown/KleriMarkdown.svelte';
	import CodeBlock from './CodeBlock.svelte';
	import ChatEmpty from './ChatEmpty.svelte';
	import Suggestions from './Suggestions.svelte';
	import Shimmer from './Shimmer.svelte';
	import IconButton from './IconButton.svelte';
	import { resolveChatLabels, type ChatLabels } from './labels.js';
	import {
		formatToolValue,
		getMessageText,
		getToolName,
		isChatBusy,
		isFilePart,
		isReasoningPart,
		isSourceUrlPart,
		isTextPart,
		isToolPart,
		type ChatFilePart,
		type ChatMessage,
		type ChatPartLike,
		type ChatReasoningPart,
		type ChatSourceUrlPart,
		type ChatStatus,
		type ChatSubmitMessage,
		type ChatToolPart
	} from './types.js';
	import type { TraceStatus } from './trace/context.js';

	type Props = {
		/** The conversation, oldest first. */
		messages: readonly ChatMessage[];
		/** Request status. `submitted` / `streaming` show progress and the Stop button. */
		status?: ChatStatus;
		/** Draft text. Bindable. */
		value?: string;
		/** Attached files. Bindable. */
		files?: File[];
		/** Called when the user sends a message or picks a suggestion. */
		onSubmit: (message: ChatSubmitMessage) => void;
		/** Stops the request in flight. Turns Send into Stop while busy. */
		onStop?: () => void;
		/** Regenerates from a message. Shows Retry on the last reply and in the error banner. */
		onRetry?: (messageId: string) => void;
		/** Clears the conversation. Shows a reset button in the header. */
		onReset?: () => void;
		/** Header title. The header is hidden without a title, `header` or `onReset`. */
		title?: string;
		description?: string;
		/** Starter prompts shown in the empty state. */
		suggestions?: readonly string[];
		/** Called when a suggestion is picked. Defaults to sending it. */
		onSuggestion?: (suggestion: string) => void;
		emptyIcon?: Component | null;
		/** Accept attachments (picker, drop and paste). @default false */
		allowFiles?: boolean;
		accept?: string;
		/** Error detail shown in the banner when `status` is `error`. */
		error?: string | null;
		/** Follow streamed text while the reader is at the end. @default true */
		autoScroll?: boolean;
		/** Show copy and retry under messages. @default true */
		showActions?: boolean;
		/** Title of a tool step. Defaults to "Running/Ran/Failed to run <tool>". */
		toolTitle?: (part: ChatToolPart, status: TraceStatus) => string;
		labels?: Partial<ChatLabels>;
		/** Replaces the default header. */
		header?: Snippet;
		/** Extra controls in the composer toolbar, e.g. a `PromptInput.Select` for the model. */
		toolbar?: Snippet;
		/** Text under the composer, e.g. a disclaimer. */
		footer?: Snippet;
		/** Draws a whole message yourself. Return to the default by not passing it. */
		message?: Snippet<[{ message: ChatMessage; streaming: boolean }]>;
		/** Draws parts the chat doesn't know (`data-*`, custom tool UIs…). */
		part?: Snippet<[{ part: ChatPartLike; message: ChatMessage; index: number }]>;
		class?: ClassValue;
	};

	let {
		messages,
		status = 'ready',
		value = $bindable(''),
		files = $bindable([]),
		onSubmit,
		onStop,
		onRetry,
		onReset,
		title,
		description,
		suggestions = [],
		onSuggestion,
		emptyIcon,
		allowFiles = false,
		accept,
		error = null,
		autoScroll = true,
		showActions = true,
		toolTitle,
		labels: labelOverrides,
		header,
		toolbar,
		footer,
		message: messageSnippet,
		part: partSnippet,
		class: className
	}: Props = $props();

	const labels = $derived(resolveChatLabels(labelOverrides));
	const busy = $derived(isChatBusy(status));
	const last = $derived(messages.at(-1));
	const lastAssistantId = $derived(messages.findLast((m) => m.role === 'assistant')?.id);
	/** Waiting on the first token: no assistant message to stream into yet. */
	const pending = $derived(busy && (last === undefined || last.role === 'user'));

	/** Disclosure state the user chose, by `messageId:partIndex`. Unset steps follow `running`. */
	let opened = $state<Record<string, boolean>>({});

	type Segment =
		| { kind: 'trace'; steps: { part: ChatReasoningPart | ChatToolPart; index: number }[] }
		| { kind: 'text'; text: string; index: number }
		| { kind: 'file'; part: ChatFilePart; index: number }
		| { kind: 'other'; part: ChatPartLike; index: number };

	function segment(message: ChatMessage): { segments: Segment[]; sources: ChatSourceUrlPart[] } {
		const segments: Segment[] = [];
		const sources: ChatSourceUrlPart[] = [];
		message.parts.forEach((part, index) => {
			if (isReasoningPart(part) || isToolPart(part)) {
				const previous = segments.at(-1);
				if (previous?.kind === 'trace') previous.steps.push({ part, index });
				else segments.push({ kind: 'trace', steps: [{ part, index }] });
			} else if (isTextPart(part)) {
				if (part.text.trim()) segments.push({ kind: 'text', text: part.text, index });
			} else if (isFilePart(part)) {
				segments.push({ kind: 'file', part, index });
			} else if (isSourceUrlPart(part)) {
				if (!sources.some((s) => s.url === part.url)) sources.push(part);
			} else {
				segments.push({ kind: 'other', part, index });
			}
		});
		return { segments, sources };
	}

	function reasoningStatus(
		part: ChatReasoningPart,
		message: ChatMessage,
		index: number,
		streaming: boolean
	): TraceStatus {
		// Once the turn has ended (finished or stopped) nothing in it is still thinking.
		if (!streaming || part.state === 'done') return 'done';
		if (part.state === 'streaming') return 'running';
		return index === message.parts.length - 1 ? 'running' : 'done';
	}

	function toolStatus(part: ChatToolPart, streaming: boolean): TraceStatus {
		if (part.state === 'output-error') return 'error';
		if (part.state === 'output-available') return 'done';
		// A call that never got output once the turn has ended was interrupted.
		return streaming ? 'running' : 'error';
	}

	function defaultToolTitle(part: ChatToolPart, stepStatus: TraceStatus): string {
		const name = getToolName(part);
		if (stepStatus === 'running') return labels.toolRunning(name);
		if (stepStatus === 'error') return labels.toolError(name);
		return labels.toolDone(name);
	}

	function hostname(url: string): string {
		try {
			return new URL(url).hostname.replace(/^www\./, '');
		} catch {
			return url;
		}
	}

	function sendSuggestion(suggestion: string) {
		if (onSuggestion) onSuggestion(suggestion);
		else if (!busy) onSubmit({ text: suggestion, files: [] });
	}

	const showHeader = $derived(Boolean(header || title || onReset));
</script>

{#snippet filePart(part: ChatFilePart, align: 'start' | 'end')}
	{#if part.mediaType.startsWith('image/')}
		<img
			src={part.url}
			alt={part.filename ?? ''}
			class={cn(
				'max-h-56 max-w-[min(80%,20rem)] rounded-kleri border border-border/50 object-cover',
				align === 'end' && 'self-end'
			)}
		/>
	{:else}
		<a
			href={part.url}
			target="_blank"
			rel="noopener noreferrer"
			download={part.filename}
			class={cn(
				'flex max-w-64 items-center gap-2 rounded-lg border border-border/60 bg-background/60 px-2.5 py-2 text-xs transition-colors hover:border-kleri-2',
				align === 'end' && 'self-end'
			)}
		>
			<FileText class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
			<span class="truncate font-medium">{part.filename ?? part.mediaType}</span>
		</a>
	{/if}
{/snippet}

{#snippet traceStep(
	step: { part: ChatReasoningPart | ChatToolPart; index: number },
	message: ChatMessage,
	streaming: boolean
)}
	{@const key = `${message.id}:${step.index}`}
	{#if isReasoningPart(step.part)}
		{@const reasoning = step.part}
		{@const stepStatus = reasoningStatus(reasoning, message, step.index, streaming)}
		{#if reasoning.text.trim()}
			<Trace.Collapsible
				status={stepStatus}
				bind:open={() => opened[key] ?? stepStatus === 'running', (next) => (opened[key] = next)}
			>
				<Trace.CollapsibleTrigger>
					<Trace.Icon />
					<Trace.Title>{stepStatus === 'running' ? labels.thinking : labels.thought}</Trace.Title>
				</Trace.CollapsibleTrigger>
				<Trace.CollapsibleContent>
					<p class="leading-relaxed whitespace-pre-wrap">{reasoning.text}</p>
				</Trace.CollapsibleContent>
			</Trace.Collapsible>
		{:else}
			<Trace.Line status={stepStatus}>
				<Trace.Icon />
				<Trace.Title>{stepStatus === 'running' ? labels.thinking : labels.thought}</Trace.Title>
			</Trace.Line>
		{/if}
	{:else}
		{@const tool = step.part as ChatToolPart}
		{@const stepStatus = toolStatus(tool, streaming)}
		{@const stepTitle = (toolTitle ?? defaultToolTitle)(tool, stepStatus)}
		{@const output =
			tool.state === 'output-error' ? (tool.errorText ?? '') : formatToolValue(tool.output)}
		{@const input = formatToolValue(tool.input)}
		{#if input || output}
			<Trace.Collapsible
				status={stepStatus}
				bind:open={() => opened[key] ?? false, (next) => (opened[key] = next)}
			>
				<Trace.CollapsibleTrigger>
					<Trace.Icon />
					<Trace.Title>{stepTitle}</Trace.Title>
				</Trace.CollapsibleTrigger>
				<Trace.CollapsibleContent>
					{#if input}
						<CodeBlock
							code={input}
							language={labels.toolInput}
							size="sm"
							wrap
							contentClass="max-h-40"
							copyLabel={labels.copyCode}
							copiedLabel={labels.copied}
						/>
					{/if}
					{#if output}
						<CodeBlock
							code={output}
							language={labels.toolOutput}
							size="sm"
							wrap
							contentClass="max-h-64"
							copyLabel={labels.copyCode}
							copiedLabel={labels.copied}
							class={tool.state === 'output-error' ? 'border-destructive/40' : undefined}
						/>
					{/if}
				</Trace.CollapsibleContent>
			</Trace.Collapsible>
		{:else}
			<Trace.Line status={stepStatus}>
				<Trace.Icon />
				<Trace.Title>{stepTitle}</Trace.Title>
			</Trace.Line>
		{/if}
	{/if}
{/snippet}

{#snippet userMessage(message: ChatMessage)}
	{@const text = getMessageText(message)}
	<Message.Root align="end" animate>
		<Message.Content>
			{#each message.parts as part, index (index)}
				{#if isFilePart(part)}
					{@render filePart(part, 'end')}
				{:else if !isTextPart(part) && partSnippet}
					{@render partSnippet({ part, message, index })}
				{/if}
			{/each}
			{#if text}
				<Bubble.Root variant="tinted" align="end">{text}</Bubble.Root>
			{/if}
		</Message.Content>
		{#if showActions && text}
			<Message.Footer>
				<Message.CopyAction {text} label={labels.copy} copiedLabel={labels.copied} />
			</Message.Footer>
		{/if}
	</Message.Root>
{/snippet}

{#snippet assistantMessage(message: ChatMessage, streaming: boolean)}
	{@const { segments, sources } = segment(message)}
	{@const text = getMessageText(message)}
	<Message.Root>
		<Message.Content class="gap-3">
			{#each segments as seg (seg.kind === 'trace' ? `t${seg.steps[0].index}` : seg.index)}
				{#if seg.kind === 'trace'}
					<Trace.Root>
						{#each seg.steps as step (step.index)}
							{@render traceStep(step, message, streaming)}
						{/each}
					</Trace.Root>
				{:else if seg.kind === 'text'}
					<KleriMarkdown
						content={seg.text}
						copyCodeLabel={labels.copyCode}
						copiedLabel={labels.copied}
						class="w-full"
					/>
				{:else if seg.kind === 'file'}
					{@render filePart(seg.part, 'start')}
				{:else if partSnippet}
					{@render partSnippet({ part: seg.part, message, index: seg.index })}
				{/if}
			{/each}
			{#if streaming && segments.length === 0}
				<Shimmer>{labels.thinking}…</Shimmer>
			{/if}
			{#if sources.length > 0}
				<div class="flex flex-col gap-1.5">
					<span class="font-spacemono text-xs text-muted-foreground">{labels.sources}</span>
					<ul class="flex flex-wrap gap-1.5">
						{#each sources as source (source.sourceId)}
							<li>
								<a
									href={source.url}
									target="_blank"
									rel="noopener noreferrer nofollow"
									title={source.title ?? source.url}
									class="inline-flex max-w-60 items-center gap-1.5 rounded-full border border-border/60 px-2.5 py-1 text-xs text-foreground transition-colors hover:border-kleri-2 hover:text-brand"
								>
									<Link class="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
									<span class="truncate">{source.title ?? hostname(source.url)}</span>
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</Message.Content>
		{#if showActions && !streaming && (text || (onRetry && message.id === lastAssistantId))}
			<Message.Footer>
				{#if text}
					<Message.CopyAction {text} label={labels.copy} copiedLabel={labels.copied} />
				{/if}
				{#if onRetry && message.id === lastAssistantId && !busy}
					<Message.Action label={labels.retry} onclick={() => onRetry(message.id)}>
						<RefreshCw />
					</Message.Action>
				{/if}
			</Message.Footer>
		{/if}
	</Message.Root>
{/snippet}

<div
	data-slot="kleri-chat"
	data-status={status}
	class={cn('flex h-full min-h-0 w-full flex-col bg-background text-foreground', className)}
>
	{#if showHeader}
		<header
			data-slot="kleri-chat-header"
			class="flex shrink-0 items-center gap-3 border-b border-border/30 px-4 py-3"
		>
			{#if header}
				{@render header()}
			{:else}
				<div class="flex min-w-0 flex-1 flex-col">
					{#if title}
						<h2 class="truncate text-sm font-semibold text-foreground">{title}</h2>
					{/if}
					{#if description}
						<p class="truncate font-spacemono text-xs text-muted-foreground">{description}</p>
					{/if}
				</div>
				{#if onReset}
					<IconButton
						label={labels.reset}
						variant="outline"
						tooltipSide="bottom"
						disabled={busy || messages.length === 0}
						onclick={() => {
							opened = {};
							onReset();
						}}
					>
						<RotateCcw />
					</IconButton>
				{/if}
			{/if}
		</header>
	{/if}

	{#if messages.length === 0 && !pending}
		<ChatEmpty title={labels.emptyTitle} description={labels.emptyDescription} icon={emptyIcon}>
			{#if suggestions.length > 0}
				<Suggestions
					{suggestions}
					label={labels.suggestions}
					disabled={busy}
					onSelect={sendSuggestion}
					class="max-w-xl"
				/>
			{/if}
		</ChatEmpty>
	{:else}
		<MessageScroller.Root {autoScroll}>
			<MessageScroller.Viewport label={labels.conversation}>
				<MessageScroller.Content
					aria-busy={busy || undefined}
					class="mx-auto w-full max-w-3xl gap-6 px-4 pt-6 pb-10"
				>
					{#each messages as message (message.id)}
						{@const streaming = busy && message.id === last?.id && message.role === 'assistant'}
						<MessageScroller.Item messageId={message.id} scrollAnchor={message.role === 'user'}>
							{#if messageSnippet}
								{@render messageSnippet({ message, streaming })}
							{:else if message.role === 'user'}
								{@render userMessage(message)}
							{:else if message.role === 'assistant'}
								{@render assistantMessage(message, streaming)}
							{:else}
								<p class="text-center font-spacemono text-xs text-muted-foreground">
									{getMessageText(message)}
								</p>
							{/if}
						</MessageScroller.Item>
					{/each}
					{#if pending}
						<MessageScroller.Item>
							<Message.Root>
								<Trace.Root>
									<Trace.Line status="running">
										<Trace.Icon />
										<Trace.Title>{labels.thinking}…</Trace.Title>
									</Trace.Line>
								</Trace.Root>
							</Message.Root>
						</MessageScroller.Item>
					{/if}
				</MessageScroller.Content>
			</MessageScroller.Viewport>
			<MessageScroller.Button label={labels.scrollToLatest} />
		</MessageScroller.Root>
	{/if}

	<div class="mx-auto flex w-full max-w-3xl shrink-0 flex-col gap-2 px-4 pb-4">
		{#if status === 'error'}
			<div
				role="alert"
				class="flex items-start gap-2.5 rounded-kleri border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
			>
				<TriangleAlert class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				<div class="flex min-w-0 flex-1 flex-col gap-0.5">
					<span class="font-medium">{labels.error}</span>
					{#if error}
						<span class="font-spacemono text-xs break-words opacity-90">{error}</span>
					{/if}
				</div>
				{#if onRetry && last}
					<button
						type="button"
						onclick={() => onRetry(last.id)}
						class="kleri-hit shrink-0 cursor-pointer rounded-lg border border-destructive/40 px-2.5 py-1 text-xs font-medium transition-colors hover:bg-destructive/15"
					>
						{labels.retry}
					</button>
				{/if}
			</div>
		{/if}

		<PromptInput.Root bind:value bind:files {status} {allowFiles} {accept} {onSubmit} {onStop}>
			{#if allowFiles}
				<PromptInput.Attachments removeLabel={labels.removeFile} />
			{/if}
			<PromptInput.Textarea label={labels.messageInput} placeholder={labels.placeholder} />
			<PromptInput.Toolbar>
				{#if allowFiles}
					<PromptInput.Attach label={labels.attachFiles} />
				{/if}
				{@render toolbar?.()}
				<PromptInput.Submit sendLabel={labels.send} stopLabel={labels.stop} />
			</PromptInput.Toolbar>
		</PromptInput.Root>

		{#if footer}
			<div class="text-center font-spacemono text-[11px] text-muted-foreground">
				{@render footer()}
			</div>
		{/if}
	</div>
</div>
