<!--
@component
A one-to-one thread. Pass messages oldest first and update their delivery
states from your app. Give the parent a height and key by conversation when
switching contacts to keep drafts and scroll positions separate.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'clsx';
	import { Check, CheckCheck, LoaderCircle, Paperclip, Send, TriangleAlert } from '@lucide/svelte';
	import { onMount, untrack } from 'svelte';
	import FilePreview from './FilePreview.svelte';
	import SendMotion from './SendMotion.svelte';
	import TypingDots from './TypingDots.svelte';
	import { cn } from '#lib/utils.js';
	import * as MessageScroller from './message-scroller/index.js';
	import * as Bubble from './bubble/index.js';
	import * as PromptInput from './prompt-input/index.js';
	import type { ChatSubmitMessage } from './types.js';
	import {
		DEFAULT_DIRECT_CHAT_LABELS,
		directMessageRows,
		type DirectChatContact,
		type DirectChatLabels,
		type DirectMessage
	} from './direct.js';

	type Props = {
		contact: DirectChatContact;
		messages: readonly DirectMessage[];
		onSubmit: (message: ChatSubmitMessage) => void;
		onRetry?: (messageId: string) => void;
		/** Whether the contact is typing. */
		typing?: boolean;
		value?: string;
		files?: File[];
		allowFiles?: boolean;
		accept?: string;
		disabled?: boolean;
		autoScroll?: boolean;
		locale?: string;
		timeZone?: string;
		labels?: Partial<DirectChatLabels>;
		headerActions?: Snippet;
		/** Extra content before the bubble, e.g. an interactive transfer. */
		messageLead?: Snippet<[DirectMessage]>;
		/** Pending items at the end of history. */
		afterMessages?: Snippet;
		/** Native attachment pickers or other tools beside the input. */
		composerActions?: Snippet;
		/** Hide the composer while leaving history accessible. */
		readOnly?: boolean;
		/** Let the caller clear the draft after an asynchronous send succeeds. */
		keepDraft?: boolean;
		/** Bind the scrolling region for history pagination. */
		viewport?: HTMLDivElement | null;
		class?: ClassValue;
	};

	let {
		contact,
		messages,
		onSubmit,
		onRetry,
		typing = false,
		value = $bindable(''),
		files = $bindable([]),
		allowFiles = false,
		accept,
		disabled = false,
		autoScroll = true,
		locale = 'en-US',
		timeZone,
		labels: overrides,
		headerActions,
		messageLead,
		afterMessages,
		composerActions,
		readOnly = false,
		keepDraft = false,
		viewport = $bindable(null),
		class: className
	}: Props = $props();

	// Each keyed row samples this once, so receipts and streaming never animate history.
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});

	let sends = $state(0);
	function submit(message: ChatSubmitMessage) {
		sends++;
		onSubmit(message);
	}

	const labels = $derived({ ...DEFAULT_DIRECT_CHAT_LABELS, ...overrides });
	const rows = $derived(directMessageRows(messages, locale, timeZone));
	const initials = $derived.by(() => {
		const words = contact.name.trim().split(/\s+/);
		const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words;
		return ends
			.map((word) => Array.from(word)[0])
			.join('')
			.toUpperCase();
	});
</script>

<div
	data-slot="kleri-direct-chat"
	class={cn('flex h-full min-h-0 w-full min-w-0 flex-col bg-background text-foreground', className)}
>
	<header class="flex shrink-0 items-center gap-3 border-b border-border/40 px-4 py-3">
		<span
			aria-hidden="true"
			class="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-background"
		>
			{initials}
			{#if contact.avatar}
				{#key contact.avatar}
					<img
						alt=""
						src={contact.avatar}
						class="absolute inset-0 size-full rounded-full object-cover"
						onerror={(event) => event.currentTarget.setAttribute('hidden', '')}
					/>
				{/key}
			{/if}
			{#if contact.online}
				<span
					class="absolute right-0 bottom-0 size-3 rounded-full border-2 border-background bg-primary"
				></span>
			{/if}
		</span>
		<div class="min-w-0 flex-1">
			<h2 class="truncate text-sm font-semibold">{contact.name}</h2>
			<p
				role="status"
				class={cn(
					'truncate font-spacemono text-xs transition-colors',
					typing ? 'text-brand' : 'text-muted-foreground'
				)}
			>
				{#if typing}
					<span class="sr-only">{`${contact.name} ${labels.typing}`}</span>
					<span aria-hidden="true" class="inline-flex items-center gap-1.5 align-top">
						{labels.typing.replace(/(?:…|\.{3})$/, '')}
						<TypingDots />
					</span>
				{:else if contact.online !== undefined}
					{contact.online ? labels.online : labels.offline}
				{:else if contact.subtitle}
					{contact.subtitle}
				{/if}
			</p>
		</div>
		{@render headerActions?.()}
	</header>

	<MessageScroller.Root {autoScroll}>
		<MessageScroller.Viewport bind:ref={viewport} label={labels.conversation}>
			<MessageScroller.Content class="mx-auto min-h-full w-full max-w-3xl px-4 py-4">
				{#each rows as row (row.message.id)}
					{@const message = row.message}
					{@const entering = untrack(() => mounted && message.id === messages.at(-1)?.id)}
					{@const mine = message.sender === 'me'}
					{#if row.showDay && row.day}
						<div
							class="mb-4 flex items-center gap-3 font-spacemono text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border/40 after:h-px after:flex-1 after:bg-border/40"
						>
							{row.day}
						</div>
					{/if}
					<MessageScroller.Item
						messageId={message.id}
						scrollAnchor={mine && message.id === messages.at(-1)?.id}
						data-outgoing={untrack(() => mine) || undefined}
						class={cn(entering && 'kleri-chat-arrive', row.lastInRun ? 'mb-4 last:mb-0' : 'mb-1')}
					>
						<Bubble.Group class={mine ? 'items-end' : 'items-start'}>
							{#if !mine && message.senderName}
								<span class="px-1 text-xs font-semibold wrap-anywhere text-brand"
									>{message.senderName}</span
								>
							{:else}
								<span class="sr-only">{mine ? labels.you : contact.name}</span>
							{/if}
							{@render messageLead?.(message)}
							{#if message.text}
								<Bubble.Root
									variant={mine ? 'tinted' : 'secondary'}
									align={mine ? 'end' : 'start'}
									class="max-w-[min(85%,65ch)] wrap-anywhere">{message.text}</Bubble.Root
								>
							{/if}
							{#each message.files ?? [] as file, index (index)}
								<FilePreview {file} {labels} outgoing={mine} />
							{/each}
							<div
								data-slot="message-receipt"
								class={row.lastInRun
									? 'flex flex-wrap items-center gap-1.5 px-1 font-spacemono text-xs text-muted-foreground'
									: 'sr-only'}
							>
								{#if row.iso}
									<time datetime={row.iso}>{row.time}</time>
								{/if}
								{#if row.status && row.lastInRun}
									<span
										data-status={row.status}
										class="inline-flex items-center gap-1 transition-colors data-[status=failed]:text-destructive data-[status=read]:text-brand"
									>
										{#key row.status}
											<span class={{ 'receipt-icon': mounted }}>
												{#if row.status === 'failed'}
													<TriangleAlert class="size-3.5" aria-hidden="true" />
												{:else if row.status === 'sending'}
													<LoaderCircle
														class="size-3.5 motion-safe:animate-spin"
														aria-hidden="true"
													/>
												{:else if row.status === 'sent'}
													<Check class="size-3.5" aria-hidden="true" />
												{:else}
													<CheckCheck class="size-3.5" aria-hidden="true" />
												{/if}
											</span>
										{/key}
										{message.statusLabel ?? labels[row.status]}
									</span>
									{#if row.status === 'failed' && onRetry}
										<button
											type="button"
											class="kleri-hit min-h-6 cursor-pointer rounded-sm px-1 text-brand underline underline-offset-2 hover:text-foreground"
											onclick={() => onRetry(message.id)}>{labels.retry}</button
										>
									{/if}
								{/if}
							</div>
						</Bubble.Group>
					</MessageScroller.Item>
				{:else}
					<p class="m-auto max-w-sm text-center text-sm wrap-anywhere text-muted-foreground">
						{labels.empty(contact.name)}
					</p>
				{/each}
				{@render afterMessages?.()}
			</MessageScroller.Content>
		</MessageScroller.Viewport>
		<MessageScroller.Button label={labels.scrollToLatest} />
	</MessageScroller.Root>

	{#if !readOnly}
		<div class="mx-auto w-full max-w-3xl shrink-0 px-3 pt-1 pb-3">
			<PromptInput.Root
				{keepDraft}
				bind:value
				bind:files
				{allowFiles}
				{accept}
				onSubmit={submit}
				{disabled}
			>
				{#if allowFiles}
					<PromptInput.Attachments
						removeLabel={labels.removeFile}
						class="kleri-scrollbar max-h-28 overflow-y-auto"
					/>
				{/if}
				<div class="flex items-end gap-1 p-2">
					{#if allowFiles}
						<PromptInput.Attach label={labels.attachFiles} class="size-9 border-transparent"
							><Paperclip /></PromptInput.Attach
						>
					{/if}
					{@render composerActions?.()}
					<PromptInput.Textarea
						label={labels.messageInput}
						placeholder={labels.placeholder}
						maxHeight={128}
						class="min-h-9 min-w-0 flex-1 px-2 py-2 leading-5 pointer-coarse:text-base"
					/>
					<SendMotion sequence={sends}>
						<PromptInput.Submit sendLabel={labels.send} class="size-9 kleri-chat-submit"
							><Send class="size-4" aria-hidden="true" /></PromptInput.Submit
						>
					</SendMotion>
				</div>
			</PromptInput.Root>
		</div>
	{/if}
</div>

<style>
	@media (prefers-reduced-motion: no-preference) {
		@starting-style {
			.receipt-icon {
				opacity: 0;
				transform: scale(0.7);
			}
		}
		.receipt-icon {
			transition:
				opacity 140ms,
				transform 180ms cubic-bezier(0.16, 1, 0.3, 1);
		}
	}
</style>
