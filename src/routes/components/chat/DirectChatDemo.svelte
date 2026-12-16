<script lang="ts">
	import { onDestroy } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { ArrowLeftRight } from '@lucide/svelte';
	import { KleriUtilityButton } from '#lib/button/index.js';
	import { KleriDirectChat, type ChatSubmitMessage, type DirectMessage } from '#lib/chat/index.js';
	import { CodePreview, PropControls } from '#lib/preview/index.js';

	import { localAttachment } from './demo-chat.svelte.js';

	const people = ['Rohan Shah', 'Anika Rao'];
	let viewer = $state(0);
	const drafts = $state(people.map(() => ({ text: '', files: [] as File[] })));
	const deliveries = new SvelteSet<ReturnType<typeof setTimeout>>();
	onDestroy(() => {
		for (const timer of deliveries) clearTimeout(timer);
		for (const message of messages) {
			for (const file of message.files ?? []) {
				if (file.url.startsWith('blob:')) URL.revokeObjectURL(file.url);
			}
		}
	});

	let props = $state({ online: true, typing: false, allowFiles: true, autoScroll: true });
	const schema = {
		online: { type: 'boolean' as const, label: 'Contact online' },
		typing: { type: 'boolean' as const, label: 'Contact typing' },
		allowFiles: {
			type: 'boolean' as const,
			label: 'Allow files',
			description: 'Attach, drop or paste a file.'
		},
		autoScroll: {
			type: 'boolean' as const,
			label: 'Auto scroll',
			description: 'Follow new messages while at the end.'
		}
	};

	const messages = $state<DirectMessage[]>([
		{
			id: '1',
			sender: 'contact',
			sentAt: '2026-05-12T09:10:00+05:30',
			text: 'Did you check the lease?'
		},
		{
			id: '2',
			sender: 'contact',
			sentAt: '2026-05-12T09:11:00+05:30',
			text: 'I’ve added my notes for the call.',
			files: [
				{
					type: 'file',
					url: '/review-notes.txt',
					mediaType: 'text/plain',
					filename: 'Review notes.txt',
					size: 186,
					previewText:
						'Lease review · Sample notes\n\n1. Confirm the handover date with the building manager.\n2. Use the revised floor plan in Schedule B.\n3. Send the clean copy to both parties after the call.'
				}
			]
		},
		{
			id: '3',
			sender: 'me',
			sentAt: '2026-05-12T09:14:00+05:30',
			text: 'Yes, I’ll update Schedule B.',
			status: 'read'
		},
		{
			id: '4',
			sender: 'contact',
			sentAt: '2026-05-12T09:16:00+05:30',
			text: 'Great, can we go over it at 3?'
		},
		{
			id: '5',
			sender: 'me',
			sentAt: '2026-05-12T09:17:00+05:30',
			text: 'Yes, I’ll send the invite.',
			status: 'delivered'
		}
	]);

	function switchSides() {
		viewer = 1 - viewer;
		for (const message of messages) {
			message.sender = message.sender === 'me' ? 'contact' : 'me';
			message.status = 'read';
		}
		props.typing = false;
	}

	function send({ text, files }: ChatSubmitMessage) {
		messages.push({
			id: crypto.randomUUID(),
			sender: 'me',
			sentAt: Date.now(),
			status: 'sending',
			text,
			files: files.map(localAttachment)
		});
		const message = messages[messages.length - 1];
		const timer = setTimeout(() => {
			deliveries.delete(timer);
			if (message.status === 'sending') message.status = 'delivered';
		}, 850);
		deliveries.add(timer);
	}

	const code = `<script lang="ts">
	import { KleriDirectChat, type DirectMessage } from '@kleri/ui/chat';

	let messages = $state<DirectMessage[]>([
		{ id: '1', sender: 'contact', sentAt: Date.now(), text: 'Free at 3?' }
	]);
${'<' + '/script>'}

<div class="h-[560px]">
	<KleriDirectChat
		contact={{ name: 'Anika Rao', online: true }}
		{messages}
		onSubmit={({ text }) => messages.push({
			id: crypto.randomUUID(), sender: 'me', sentAt: Date.now(), text
		})}
	/>
</div>`;
</script>

<section id="kleri-direct-chat" class="scroll-mt-8 space-y-6">
	<div class="space-y-2">
		<h2 class="text-2xl font-bold text-foreground">KleriDirectChat</h2>
		<p class="text-muted-foreground">
			Send as {people[viewer]}, then switch sides to reply. Messages and files stay local.
		</p>
	</div>
	<div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
		<div class="min-w-0 space-y-4 lg:col-span-2">
			<div
				class="h-[min(580px,100dvh-16rem)] min-h-80 min-w-0 overflow-hidden rounded-kleri border border-border/50 bg-card/30 lg:h-[min(680px,72dvh)]"
			>
				<KleriDirectChat
					contact={{ name: people[1 - viewer], online: props.online }}
					{messages}
					onSubmit={send}
					bind:value={drafts[viewer].text}
					bind:files={drafts[viewer].files}
					typing={props.typing}
					allowFiles={props.allowFiles}
					autoScroll={props.autoScroll}
					timeZone="Asia/Kolkata"
					class="bg-transparent"
				>
					{#snippet headerActions()}
						<KleriUtilityButton
							size="xs"
							variant="outline"
							class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap"
							onclick={switchSides}
						>
							<ArrowLeftRight class="size-4" aria-hidden="true" /> Switch sides
						</KleriUtilityButton>
					{/snippet}
				</KleriDirectChat>
			</div>
			<CodePreview component="KleriDirectChat" props={{}} {code} />
		</div>
		<div class="h-fit min-w-0 rounded-kleri border border-border/50 bg-card/30 p-6">
			<h3
				class="mb-4 font-spacemono text-sm font-semibold tracking-wider text-foreground uppercase"
			>
				Props
			</h3>
			<PropControls {schema} bind:values={props} />
		</div>
	</div>
</section>
