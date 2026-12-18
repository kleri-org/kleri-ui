<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import {
		initialCropRect,
		moveCropRect,
		resizeCropRect,
		toPixelCropRect,
		type CropHandle,
		type CropRect,
		type ImageCropOptions
	} from './crop-utils.js';
	import KleriButton from '#lib/button/KleriButton/KleriButton.svelte';
	import KleriUtilityButton from '#lib/button/KleriUtilityButton/KleriUtilityButton.svelte';

	type Props = {
		/** Whether the crop dialog is open. Bindable. */
		open?: boolean;
		/** Image URL to crop. */
		src: string;
		/** Fixed width / height ratio. Omit for a free crop. */
		aspectRatio?: ImageCropOptions['aspectRatio'];
		/** Mask shape drawn over the image. */
		shape?: ImageCropOptions['shape'];
		/** Dialog heading. @default "Crop image" */
		title?: ImageCropOptions['title'];
		/** Optional line under the heading. */
		description?: ImageCropOptions['description'];
		/** Primary action label. @default "Apply crop" */
		confirmLabel?: ImageCropOptions['confirmLabel'];
		/** Alt text for the image being cropped. */
		alt?: string;
		/** Disables the actions while the caller commits the crop. */
		busy?: boolean;
		/** Failure from the caller, shown under the preview. */
		error?: string | null;
		/**
		 * Called with the crop rectangle in natural image pixels. Return `false`
		 * (or throw) to keep the dialog open, e.g. when the crop fails.
		 */
		onConfirm: (rect: CropRect) => boolean | void | Promise<boolean | void>;
		/** Called when the user dismisses the dialog without applying. */
		onCancel?: () => void;
	};

	let {
		open = $bindable(false),
		src,
		aspectRatio,
		shape = 'rect',
		title = 'Crop image',
		description,
		confirmLabel = 'Apply crop',
		alt = 'Image to crop',
		busy = false,
		error = null,
		onConfirm,
		onCancel
	}: Props = $props();

	const CORNER_HANDLES: Array<{
		handle: CropHandle;
		left: string;
		top: string;
		cursor: string;
	}> = [
		{ handle: 'nw', left: '0%', top: '0%', cursor: 'cursor-nwse-resize' },
		{ handle: 'ne', left: '100%', top: '0%', cursor: 'cursor-nesw-resize' },
		{ handle: 'se', left: '100%', top: '100%', cursor: 'cursor-nwse-resize' },
		{ handle: 'sw', left: '0%', top: '100%', cursor: 'cursor-nesw-resize' }
	];

	const EDGE_HANDLES = [
		{ handle: 'n' as CropHandle, left: '50%', top: '0%', cursor: 'cursor-ns-resize' },
		{ handle: 's' as CropHandle, left: '50%', top: '100%', cursor: 'cursor-ns-resize' },
		{ handle: 'e' as CropHandle, left: '100%', top: '50%', cursor: 'cursor-ew-resize' },
		{ handle: 'w' as CropHandle, left: '0%', top: '50%', cursor: 'cursor-ew-resize' }
	];

	const aspect = $derived(
		typeof aspectRatio === 'number' && Number.isFinite(aspectRatio) && aspectRatio > 0
			? aspectRatio
			: null
	);
	const handles = $derived(aspect ? CORNER_HANDLES : [...CORNER_HANDLES, ...EDGE_HANDLES]);

	let natural = $state({ width: 0, height: 0 });
	let rect = $state<CropRect | null>(null);
	let stageEl = $state<HTMLElement | null>(null);
	let selectionEl = $state<HTMLElement | null>(null);
	let imageError = $state<string | null>(null);
	let localError = $state<string | null>(null);
	let submitting = $state(false);

	type DragState = {
		handle: CropHandle | 'move';
		startX: number;
		startY: number;
		startRect: CropRect;
		scaleX: number;
		scaleY: number;
	};
	let drag: DragState | null = null;

	const displayError = $derived(error ?? imageError ?? localError);
	const disabled = $derived(busy || submitting || !rect || natural.width === 0);

	const selectionStyle = $derived.by(() => {
		if (!rect || natural.width <= 0 || natural.height <= 0) return '';
		const left = (rect.x / natural.width) * 100;
		const top = (rect.y / natural.height) * 100;
		const width = (rect.width / natural.width) * 100;
		const height = (rect.height / natural.height) * 100;
		return `left:${left}%;top:${top}%;width:${width}%;height:${height}%`;
	});

	// Opening with a new image clears the previous selection and errors; the
	// image's load event fills the dimensions and initial rectangle in.
	$effect.pre(() => {
		if (!open) return;
		natural = { width: 0, height: 0 };
		rect = null;
		imageError = null;
		localError = null;
		submitting = false;
		drag = null;
	});

	function handleImageLoad(event: Event) {
		const image = event.currentTarget as HTMLImageElement;
		natural = { width: image.naturalWidth, height: image.naturalHeight };
		rect = initialCropRect(image.naturalWidth, image.naturalHeight, aspect ?? undefined);
		imageError = null;
	}

	function handleImageError() {
		natural = { width: 0, height: 0 };
		rect = null;
		imageError = 'That image could not be previewed.';
	}

	function resetSelection() {
		if (natural.width <= 0 || natural.height <= 0) return;
		rect = initialCropRect(natural.width, natural.height, aspect ?? undefined);
		localError = null;
	}

	function startDrag(
		event: PointerEvent,
		handle: CropHandle | 'move',
		bounds?: { left: number; top: number; width: number; height: number }
	) {
		if (disabled || !rect || !stageEl) return;
		if (handle !== 'move') event.stopPropagation();
		event.preventDefault();

		const box = bounds ?? stageEl.getBoundingClientRect();
		if (box.width <= 0 || box.height <= 0) return;

		selectionEl?.setPointerCapture?.(event.pointerId);
		drag = {
			handle,
			startX: event.clientX,
			startY: event.clientY,
			startRect: { ...rect },
			scaleX: natural.width / box.width,
			scaleY: natural.height / box.height
		};
	}

	function handlePointerMove(event: PointerEvent) {
		if (!drag || !rect) return;
		const dx = (event.clientX - drag.startX) * drag.scaleX;
		const dy = (event.clientY - drag.startY) * drag.scaleY;

		if (drag.handle === 'move') {
			rect = moveCropRect(drag.startRect, dx, dy, natural.width, natural.height);
		} else {
			rect = resizeCropRect(
				drag.startRect,
				drag.handle,
				dx,
				dy,
				natural.width,
				natural.height,
				aspect ?? undefined
			);
		}
	}

	function endDrag(event: PointerEvent) {
		if (!drag) return;
		drag = null;
		if (selectionEl?.hasPointerCapture?.(event.pointerId)) {
			selectionEl.releasePointerCapture(event.pointerId);
		}
	}

	function handleSelectionKeyDown(event: KeyboardEvent) {
		if (disabled || !rect) return;
		const step = Math.max(1, Math.round(Math.min(natural.width, natural.height) * 0.02));
		const horizontal = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
		const vertical = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
		if (horizontal === 0 && vertical === 0) return;

		event.preventDefault();
		if (event.shiftKey) {
			if (aspect) {
				// Corner resize keeps the fixed ratio.
				rect = resizeCropRect(
					rect,
					'se',
					horizontal,
					vertical,
					natural.width,
					natural.height,
					aspect
				);
			} else if (horizontal !== 0) {
				rect = resizeCropRect(rect, 'e', horizontal, 0, natural.width, natural.height);
			} else {
				rect = resizeCropRect(rect, 's', 0, vertical, natural.width, natural.height);
			}
		} else {
			rect = moveCropRect(rect, horizontal, vertical, natural.width, natural.height);
		}
	}

	async function handleConfirm() {
		if (disabled || !rect || natural.width <= 0 || natural.height <= 0) return;
		submitting = true;
		localError = null;
		const pixelRect = toPixelCropRect(rect, natural.width, natural.height);
		try {
			const result = await onConfirm(pixelRect);
			if (result !== false) open = false;
		} catch (err) {
			localError = err instanceof Error ? err.message : 'That image could not be cropped.';
		} finally {
			submitting = false;
		}
	}

	function handleCancel() {
		if (submitting) return;
		onCancel?.();
		open = false;
	}

	function handleOpenChange(next: boolean) {
		if (!next && !submitting) onCancel?.();
		open = next;
	}
</script>

<DialogPrimitive.Root bind:open onOpenChange={handleOpenChange}>
	<DialogPrimitive.Portal>
		<DialogPrimitive.Overlay
			class="fixed inset-0 z-50 kleri-scrim data-closed:animate-out data-closed:duration-200 data-closed:fade-out-0 data-open:animate-in data-open:duration-300 data-open:ease-out data-open:fade-in-0"
		/>
		<DialogPrimitive.Content
			class="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(600px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-kleri border border-border/50 bg-background p-5 shadow-lg shadow-black/40 outline-hidden"
		>
			<div class="space-y-1 pr-6">
				<DialogPrimitive.Title class="text-base leading-none font-semibold tracking-tight">
					{title}
				</DialogPrimitive.Title>
				<DialogPrimitive.Description class="text-xs text-muted-foreground">
					{description ??
						(aspect
							? 'Drag the crop area or its corners to frame the subject.'
							: 'Drag the crop area or its edges to trim the image.')}
				</DialogPrimitive.Description>
			</div>

			<div
				class="flex min-h-0 flex-1 items-center justify-center overflow-auto rounded-lg bg-muted/30 p-2"
			>
				{#if natural.width === 0 && !imageError}
					<p class="py-12 text-xs text-muted-foreground">Loading image…</p>
				{/if}
				<div
					bind:this={stageEl}
					class="relative inline-block {natural.width === 0 && !imageError ? 'hidden' : ''}"
				>
					<img
						{src}
						{alt}
						draggable="false"
						class="block max-h-[55vh] max-w-full rounded-sm select-none"
						onload={handleImageLoad}
						onerror={handleImageError}
					/>
					{#if rect && natural.width > 0 && natural.height > 0}
						<div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
							<div
								class="absolute shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] {shape === 'circle'
									? 'rounded-full'
									: ''}"
								style={selectionStyle}
							></div>
						</div>
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
						<!-- The selection is a custom two-axis crop widget: pointer drag and arrow keys move it, Shift+arrows resize it. -->
						<div
							bind:this={selectionEl}
							class="absolute cursor-move touch-none border-2 border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary {shape ===
							'circle'
								? 'rounded-full'
								: ''}"
							style={selectionStyle}
							role="application"
							aria-label="Crop area. Drag to move, or use arrow keys to move and Shift with arrow keys to resize."
							tabindex={disabled ? -1 : 0}
							onpointerdown={(event) => startDrag(event, 'move')}
							onpointermove={handlePointerMove}
							onpointerup={endDrag}
							onpointercancel={endDrag}
							onkeydown={handleSelectionKeyDown}
						>
							{#each handles as item (item.handle)}
								<button
									type="button"
									class="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-primary bg-background shadow-xs after:absolute after:-inset-2 after:content-[''] {item.cursor}"
									style:left={item.left}
									style:top={item.top}
									aria-hidden="true"
									tabindex="-1"
									onpointerdown={(event) => startDrag(event, item.handle)}
								></button>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			{#if displayError}
				<p class="text-xs text-destructive" role="alert">{displayError}</p>
			{/if}

			<div class="flex items-center justify-between gap-3">
				<KleriUtilityButton
					type="button"
					variant="ghost"
					size="sm"
					{disabled}
					onclick={resetSelection}
				>
					Reset
				</KleriUtilityButton>
				<div class="flex items-center gap-2">
					<KleriUtilityButton
						type="button"
						variant="outline"
						size="sm"
						disabled={submitting || busy}
						onclick={handleCancel}
					>
						Cancel
					</KleriUtilityButton>
					<KleriButton
						type="button"
						class="inline-flex h-9 w-auto items-center px-4 text-sm"
						{disabled}
						onclick={handleConfirm}
					>
						{submitting || busy ? 'Cropping…' : confirmLabel}
					</KleriButton>
				</div>
			</div>
		</DialogPrimitive.Content>
	</DialogPrimitive.Portal>
</DialogPrimitive.Root>
