<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Bot, Brain, Gauge } from '@lucide/svelte';
	import {
		KleriChat,
		KleriMarkdown,
		Bubble,
		Message,
		PromptInput,
		Trace,
		type BubbleVariant,
		type PromptInputSelectItem
	} from '#lib/chat/index.js';
	import { PropControls, CodePreview } from '#lib/preview/index.js';
	import DirectChatDemo from './DirectChatDemo.svelte';
	import { DemoChat, DEMO_SUGGESTIONS } from './demo-chat.svelte.js';

	// Split so the literal doesn't end this <script> block.
	const SCRIPT_CLOSE = '<' + '/script>';
	// Built at runtime: Vite's dependency scanner reads quoted imports in Svelte
	// sources, and @ai-sdk/svelte is not a dependency of this demo.
	const AI_SDK_IMPORT = 'im' + 'port { Chat } from ' + "'@ai-sdk/svelte';";

	const chat = new DemoChat();
	onDestroy(chat.reset);

	let chatProps = $state({
		title: 'New thread',
		description: 'Ask the agent to change your code.',
		allowFiles: true,
		autoScroll: true,
		showActions: true,
		showSuggestions: true
	});
	const chatSchema = {
		title: { type: 'string' as const, label: 'Title' },
		description: { type: 'string' as const, label: 'Description' },
		allowFiles: {
			type: 'boolean' as const,
			label: 'Allow files',
			description: 'Attach, drop or paste files into the composer.'
		},
		autoScroll: {
			type: 'boolean' as const,
			label: 'Auto scroll',
			description: 'Follow the reply while you are at the end of the thread.'
		},
		showActions: { type: 'boolean' as const, label: 'Message actions' },
		showSuggestions: { type: 'boolean' as const, label: 'Suggestions' }
	};

	const models: PromptInputSelectItem[] = [
		{ value: 'opus', label: 'Opus 5.5', description: 'Deepest reasoning', group: 'Anthropic' },
		{ value: 'sonnet', label: 'Sonnet 5.5', description: 'Balanced', group: 'Anthropic' },
		{ value: 'haiku', label: 'Haiku 5.5', description: 'Fastest', group: 'Anthropic' }
	];
	const efforts: PromptInputSelectItem[] = [
		{ value: 'low', label: 'Low' },
		{ value: 'medium', label: 'Medium' },
		{ value: 'high', label: 'High' }
	];
	let model = $state('sonnet');
	let effort = $state('medium');

	const usageCode = `<script lang="ts">
	${AI_SDK_IMPORT}
	import { KleriChat, PromptInput } from '@kleri/ui/chat';

	const chat = new Chat({});
	let model = $state('sonnet');
${SCRIPT_CLOSE}

<div class="h-[640px]">
	<KleriChat
		messages={chat.messages}
		status={chat.status}
		error={chat.error?.message}
		onSubmit={({ text, files }) => chat.sendMessage({ text, files })}
		onStop={() => chat.stop()}
		onRetry={(messageId) => chat.regenerate({ messageId })}
		onReset={() => (chat.messages = [])}
		title="New thread"
		suggestions={['Add a save button', 'Compare the brand colors']}
		allowFiles
	>
		{#snippet toolbar()}
			<PromptInput.Select label="Model" items={models} bind:value={model} />
		{/snippet}
	</KleriChat>
</div>`;

	// Primitives
	const bubbleVariants: BubbleVariant[] = [
		'default',
		'secondary',
		'muted',
		'tinted',
		'brand',
		'outline',
		'destructive'
	];

	let reasoningOpen = $state(false);
	let toolOpen = $state(true);
	let composerValue = $state('');
	let composerLog = $state<string[]>([]);

	const markdownSample = `### Markdown, rendered safely

Replies support **strong**, *emphasis*, ~~strikethrough~~, \`inline code\`, [links](https://ui.kleri.org) and lists:

1. Parsed into a tree, never \`{@html}\`
2. Streaming-friendly: an unclosed \`**\` stays literal
   - nested lists work too

> Raw HTML like <script>alert(1)${SCRIPT_CLOSE} renders as text.`;

	const primitivesCode = `<script lang="ts">
	import { Bubble, Message, PromptInput, Trace } from '@kleri/ui/chat';
${SCRIPT_CLOSE}

<Message.Root align="end">
	<Bubble.Root variant="tinted" align="end">Can you run the tests?</Bubble.Root>
</Message.Root>

<Message.Root>
	<Message.Content>
		<Trace.Root>
			<Trace.Collapsible status="done" bind:open>
				<Trace.CollapsibleTrigger>
					<Trace.Icon />
					<Trace.Title>Ran run_tests</Trace.Title>
				</Trace.CollapsibleTrigger>
				<Trace.CollapsibleContent>…</Trace.CollapsibleContent>
			</Trace.Collapsible>
		</Trace.Root>
		<KleriMarkdown content={reply} />
	</Message.Content>
	<Message.Footer>
		<Message.CopyAction text={reply} />
	</Message.Footer>
</Message.Root>

<PromptInput.Root bind:value onSubmit={({ text }) => send(text)}>
	<PromptInput.Textarea placeholder="Ask anything…" />
	<PromptInput.Toolbar>
		<PromptInput.Select label="Model" items={models} bind:value={model} />
		<PromptInput.Submit />
	</PromptInput.Toolbar>
</PromptInput.Root>`;
</script>

<div class="space-y-16">
	<!-- Page header -->
	<div class="space-y-2">
		<div class="mb-2 flex items-center gap-2 font-spacemono text-sm text-muted-foreground">
			<a href="/" class="transition-colors hover:text-brand">Kleri UI</a>
			<span>/</span>
			<a href="/components" class="transition-colors hover:text-brand">Components</a>
			<span>/</span>
			<span class="text-foreground">Chat</span>
		</div>
		<h1 class="text-4xl font-bold text-foreground">Chat</h1>
		<p class="text-lg text-muted-foreground">
			Streaming agent conversations and
			<a
				href="#kleri-direct-chat"
				class="text-brand underline underline-offset-4 hover:text-foreground">one-to-one messages</a
			>.
		</p>
	</div>

	<!-- KleriChat -->
	<section id="kleri-chat" class="scroll-mt-8 space-y-6">
		<div class="space-y-2">
			<h2 class="text-2xl font-bold text-foreground">KleriChat</h2>
			<p class="text-muted-foreground">
				A complete thread that takes AI SDK messages as they are. This demo streams scripted replies
				locally: try the suggestions, Stop, Retry and Reset.
			</p>
		</div>
		<div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
			<div class="min-w-0 space-y-4 lg:col-span-2">
				<div
					class="h-[640px] min-w-0 overflow-hidden rounded-kleri border border-border/50 bg-card/30"
				>
					<KleriChat
						messages={chat.messages}
						status={chat.status}
						error={chat.error}
						onSubmit={chat.send}
						onStop={chat.stop}
						onRetry={chat.regenerate}
						onReset={chat.reset}
						title={chatProps.title}
						description={chatProps.description}
						suggestions={chatProps.showSuggestions ? DEMO_SUGGESTIONS : []}
						allowFiles={chatProps.allowFiles}
						autoScroll={chatProps.autoScroll}
						showActions={chatProps.showActions}
						emptyIcon={Bot}
						class="bg-transparent"
					>
						{#snippet toolbar()}
							<PromptInput.Select label="Model" items={models} bind:value={model} />
							<PromptInput.Select label="Effort" items={efforts} bind:value={effort} />
						{/snippet}
						{#snippet footer()}
							Scripted demo. Replies are not generated.
						{/snippet}
					</KleriChat>
				</div>
				<CodePreview component="KleriChat" props={{}} code={usageCode} />
			</div>
			<div class="h-fit min-w-0 rounded-kleri border border-border/50 bg-card/30 p-6">
				<h3
					class="mb-4 font-spacemono text-sm font-semibold tracking-wider text-foreground uppercase"
				>
					Props
				</h3>
				<PropControls schema={chatSchema} bind:values={chatProps} />
			</div>
		</div>
	</section>

	<DirectChatDemo />

	<!-- Primitives -->
	<section id="chat-primitives" class="scroll-mt-8 space-y-6">
		<div class="space-y-2">
			<h2 class="text-2xl font-bold text-foreground">Primitives</h2>
			<p class="text-muted-foreground">
				<code class="font-spacemono text-sm">Message</code>,
				<code class="font-spacemono text-sm">Bubble</code>,
				<code class="font-spacemono text-sm">Trace</code>,
				<code class="font-spacemono text-sm">PromptInput</code> and
				<code class="font-spacemono text-sm">MessageScroller</code> compose into your own layout.
			</p>
		</div>

		<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
			<div class="min-w-0 space-y-3 rounded-kleri border border-border/50 bg-card/30 p-6">
				<h3 class="font-spacemono text-sm font-semibold tracking-wider text-foreground uppercase">
					Bubble variants
				</h3>
				<div class="flex flex-col gap-2">
					{#each bubbleVariants as variant, i (variant)}
						<Bubble.Root {variant} align={i % 2 === 0 ? 'start' : 'end'}>{variant}</Bubble.Root>
					{/each}
				</div>
			</div>

			<div class="min-w-0 space-y-3 rounded-kleri border border-border/50 bg-card/30 p-6">
				<h3 class="font-spacemono text-sm font-semibold tracking-wider text-foreground uppercase">
					Trace
				</h3>
				<Message.Root>
					<Message.Content>
						<Trace.Root>
							<Trace.Collapsible status="done" bind:open={reasoningOpen}>
								<Trace.CollapsibleTrigger>
									<Trace.Icon icon={Brain} />
									<Trace.Title>Thought for 4 seconds</Trace.Title>
								</Trace.CollapsibleTrigger>
								<Trace.CollapsibleContent>
									<p>Reuse KleriButton and only add the loading state.</p>
								</Trace.CollapsibleContent>
							</Trace.Collapsible>
							<Trace.Line status="running">
								<Trace.Icon />
								<Trace.Title>Running search_files</Trace.Title>
							</Trace.Line>
							<Trace.Collapsible status="error" bind:open={toolOpen}>
								<Trace.CollapsibleTrigger>
									<Trace.Icon />
									<Trace.Title>Failed to run deploy_preview</Trace.Title>
								</Trace.CollapsibleTrigger>
								<Trace.CollapsibleContent>
									<p class="font-spacemono text-xs">wrangler: not authenticated.</p>
								</Trace.CollapsibleContent>
							</Trace.Collapsible>
						</Trace.Root>
					</Message.Content>
					<Message.Footer persistent>
						<Message.CopyAction text="Reuse KleriButton and only add the loading state." />
						<Message.Action label="Faster responses">
							<Gauge />
						</Message.Action>
					</Message.Footer>
				</Message.Root>
			</div>

			<div class="min-w-0 space-y-3 rounded-kleri border border-border/50 bg-card/30 p-6">
				<h3 class="font-spacemono text-sm font-semibold tracking-wider text-foreground uppercase">
					KleriMarkdown
				</h3>
				<KleriMarkdown content={markdownSample} />
			</div>

			<div class="min-w-0 space-y-3 rounded-kleri border border-border/50 bg-card/30 p-6">
				<h3 class="font-spacemono text-sm font-semibold tracking-wider text-foreground uppercase">
					PromptInput
				</h3>
				<PromptInput.Root
					bind:value={composerValue}
					onSubmit={({ text }) => (composerLog = [...composerLog, text])}
				>
					<PromptInput.Textarea label="Standalone message" placeholder="Type and press Enter…" />
					<PromptInput.Toolbar>
						<PromptInput.Select label="Model" items={models} bind:value={model} />
						<PromptInput.Submit />
					</PromptInput.Toolbar>
				</PromptInput.Root>
				{#if composerLog.length > 0}
					<ul class="space-y-1 font-spacemono text-xs text-muted-foreground" aria-label="Sent">
						{#each composerLog as entry, i (i)}
							<li>→ {entry}</li>
						{/each}
					</ul>
				{/if}
			</div>
		</div>
		<CodePreview component="Message" props={{}} code={primitivesCode} />
	</section>
</div>
