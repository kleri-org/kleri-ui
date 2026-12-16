<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Send } from '@lucide/svelte';

	let { sequence, children }: { sequence: number; children: Snippet } = $props();
	// The button stays mounted and usable, even when it turns into Stop mid-flight.
	const path = 'M0 0 C16 -28 4 -54 -36 -68';
</script>

<div class="relative ml-auto flex shrink-0">
	{@render children()}
	{#key sequence}
		{#if sequence}
			<span
				data-slot="send-motion"
				class="launch pointer-events-none absolute inset-0 z-10 text-brand"
				aria-hidden="true"
			>
				<span class="absolute top-1/2 left-1/2">
					<svg class="trail absolute overflow-visible" width="1" height="1" fill="none">
						<path
							d={path}
							pathLength="100"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"
						/>
					</svg>
					<span class="plane absolute" style:offset-path={'path("' + path + '")'}>
						<Send size={19} fill="var(--color-background)" />
					</span>
				</span>
			</span>
		{/if}
	{/key}
</div>

<style>
	.launch {
		display: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		.launch {
			display: block;
			--flight: 420ms cubic-bezier(0.36, 0, 0.3, 1) both;
		}
		.launch::before {
			content: '';
			position: absolute;
			inset: 0;
			border-radius: 50%;
			border: 1.5px solid currentColor;
			animation: ripple 410ms ease-out both;
		}
		.plane {
			offset-rotate: auto 45deg;
			animation: flight var(--flight);
		}
		.trail {
			stroke-dasharray: 24 100;
			animation: draw var(--flight);
		}
	}
	@keyframes ripple {
		from {
			transform: scale(0.82);
			opacity: 0.85;
		}
		to {
			transform: scale(1.65);
			opacity: 0;
		}
	}
	@keyframes flight {
		from {
			offset-distance: 0%;
			opacity: 0;
		}
		20%,
		48% {
			opacity: 1;
		}
		80% {
			opacity: 0;
		}
		to {
			offset-distance: 100%;
			opacity: 0;
		}
	}
	@keyframes draw {
		from {
			stroke-dashoffset: 30;
			opacity: 0;
		}
		30% {
			opacity: 0.65;
		}
		to {
			stroke-dashoffset: -96;
			opacity: 0;
		}
	}
</style>
