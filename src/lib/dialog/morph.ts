/**
 * Shared-element morph between a dialog trigger and the dialog panel.
 *
 * The panel is laid out at its final size and position from the first frame
 * and is never scaled. Instead a rounded clip window (`clip-path: inset()`)
 * travels from the trigger's box to the panel's box while the panel is
 * translated along with it, so the surface reads as the trigger growing into
 * the dialog. Because nothing is scaled, text stays crisp, borders keep their
 * width and corners stay round on every frame, whatever the trigger's shape:
 * a 1000×44 table row morphs as cleanly as a square button.
 *
 * Every frame is described by a `MorphState` in viewport coordinates, which
 * doesn't depend on where the panel happens to be laid out. That makes a
 * transition restartable from wherever it is: closing mid-open, reopening
 * mid-close, or the panel changing size mid-flight (content loading in) all
 * continue from the current frame instead of jumping.
 */

export interface Box {
	left: number;
	top: number;
	width: number;
	height: number;
}

/** Maps linear progress in [0, 1] to eased progress (a spring may overshoot 1). */
export type Ease = (t: number) => number;

export interface Timing {
	/** Milliseconds. */
	duration: number;
	ease: Ease;
}

/** Marks the panel while a transition runs; the value is `<mode>-<in|out>`. */
export const MORPH_ATTR = 'data-kleri-morph';
/** Marks the panel's content wrapper, which fades separately from the surface. */
export const MORPH_CONTENT_ATTR = 'data-kleri-morph-content';

/** Sample spacing for baked keyframes: one per 60Hz frame, interpolated linearly in between. */
const FRAME_MS = 1000 / 60;
/** A spring is considered settled once it stays within this distance of its target. */
const SETTLE_EPSILON = 0.001;
/**
 * How far past the panel's edges the clip opens once it lands. A clip cuts
 * off the panel's drop shadow; opening it this far reveals the shadow by the
 * end of the transition instead of popping it in when the clip is removed.
 */
export const SHADOW_BLEED = 96;
/** The window lets the shadow out only once it is this close to the panel's edges, in px. */
const BLEED_GATE = 4;
/** An origin narrower or shorter than this (once cut to what's visible) isn't morphed from. */
const MIN_ORIGIN = 4;
/** Shortest re-aimed transition, so a late resize still glides instead of snapping. */
const MIN_RETARGET_MS = 160;

/**
 * Closed-form damped spring from 0 to 1, parameterised like SwiftUI's
 * `spring(duration:bounce:)`: `perceptual` (seconds) is roughly how long the
 * motion feels, `bounce` in [0, 1) trades damping for overshoot. The returned
 * duration runs until the spring settles, so the animation never ends on a
 * visible jump.
 */
export function spring(perceptual: number, bounce = 0): Timing {
	const omega = (2 * Math.PI) / perceptual;
	const zeta = 1 - Math.min(Math.max(bounce, 0), 0.95);

	let position: (seconds: number) => number;
	if (zeta < 1) {
		const decay = zeta * omega;
		const omegaD = omega * Math.sqrt(1 - zeta * zeta);
		const k = decay / omegaD;
		position = (s) => 1 - Math.exp(-decay * s) * (Math.cos(omegaD * s) + k * Math.sin(omegaD * s));
	} else {
		position = (s) => 1 - Math.exp(-omega * s) * (1 + omega * s);
	}

	let duration = 0;
	for (let ms = 0; ms <= 3000; ms++) {
		if (Math.abs(1 - position(ms / 1000)) > SETTLE_EPSILON) duration = ms + 1;
	}

	return {
		duration,
		ease: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : position((t * duration) / 1000))
	};
}

/** `cubic-bezier()` as a function, for curves that have to be baked into keyframes. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): Ease {
	const cx = 3 * x1;
	const bx = 3 * (x2 - x1) - cx;
	const ax = 1 - cx - bx;
	const cy = 3 * y1;
	const by = 3 * (y2 - y1) - cy;
	const ay = 1 - cy - by;

	const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
	const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
	const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

	const solveT = (x: number) => {
		let t = x;
		for (let i = 0; i < 8; i++) {
			const error = sampleX(t) - x;
			if (Math.abs(error) < 1e-6) return t;
			const slope = slopeX(t);
			if (Math.abs(slope) < 1e-6) break;
			t -= error / slope;
		}
		// Newton stalled on a flat stretch: fall back to bisection.
		let lo = 0;
		let hi = 1;
		t = x;
		while (hi - lo > 1e-6) {
			if (sampleX(t) < x) lo = t;
			else hi = t;
			t = (lo + hi) / 2;
		}
		return t;
	};

	return (t) => (t <= 0 ? 0 : t >= 1 ? 1 : sampleY(solveT(t)));
}

/**
 * Opening: a critically damped spring. It has no overshoot, because a large
 * surface that wobbles reads as cheap. Most of the travel is done in about
 * 250ms and the rest is a soft settle.
 */
export const OPEN_TIMING = spring(0.36, 0);
/**
 * `timing` cut short once it is `threshold` of the way there, renormalised to
 * end on 1. A spring's tail is a sub-pixel crawl; when nothing visible
 * happens in it, there's no reason to wait for it.
 */
export function trim(timing: Timing, threshold: number): Timing {
	let end = 1;
	for (let i = 1; i <= 1000; i++) {
		if (timing.ease(i / 1000) >= threshold) {
			end = i / 1000;
			break;
		}
	}
	const last = timing.ease(end);
	return {
		duration: Math.round(timing.duration * end),
		ease: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : timing.ease(t * end) / last)
	};
}

/**
 * Closing: the same critically damped motion as opening, a little quicker.
 * It eases out of rest instead of lurching, and lands softly. It is trimmed
 * once it has landed, because by then the surface has already crossfaded
 * into the trigger.
 */
export const CLOSE_TIMING = trim(spring(0.3, 0), 0.99);

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const round = (n: number) => Math.round(n * 1e3) / 1e3;
const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);

/** Linear 0 → 1 ramp between two points of a timeline. */
export function ramp(t: number, start: number, end: number) {
	if (t <= start) return 0;
	if (t >= end) return 1;
	return (t - start) / (end - start);
}

export function lerpBox(from: Box, to: Box, t: number): Box {
	return {
		left: lerp(from.left, to.left, t),
		top: lerp(from.top, to.top, t),
		width: lerp(from.width, to.width, t),
		height: lerp(from.height, to.height, t)
	};
}

/** Everything that changes during a morph, in viewport coordinates. */
export interface MorphState {
	/** The visible surface: where the clip window sits on screen. */
	box: Box;
	/** Corner radius of the surface, in px. */
	radius: number;
	/** Panel opacity. */
	surface: number;
	/** Content opacity. */
	content: number;
	/** Panel fill, from the trigger's (0) to the panel's own (1). */
	fill: number;
	/** 0 clips exactly to the surface; 1 opens the clip far enough to show the shadow. */
	bleed: number;
	/** Trigger opacity. */
	trigger: number;
}

export interface MorphStyles {
	/** For the panel; composited. */
	transform: string;
	/** For the panel. */
	clipPath: string;
}

/**
 * Where the panel (laid out at `panel`) has to sit, and how it is clipped, to
 * show `state`. The clip window is anchored to the top centre of the panel,
 * so the dialog's header is what grows out of the trigger. A surface bigger
 * than the panel (a table row wider than the dialog) is capped to the
 * panel's size around its own centre.
 */
export function morphStyles(state: MorphState, panel: Box): MorphStyles {
	const width = Math.min(state.box.width, panel.width);
	const height = Math.min(state.box.height, panel.height);
	const left = state.box.left + (state.box.width - width) / 2;
	const top = state.box.top + (state.box.height - height) / 2;

	// The window's offset inside the panel.
	const windowLeft = (panel.width - width) / 2;
	const windowTop = 0;
	const x = left - (panel.left + windowLeft);
	const y = top - (panel.top + windowTop);

	const radius = Math.max(Math.min(state.radius, width / 2, height / 2), 0);
	const gaps = [
		windowTop,
		panel.width - windowLeft - width,
		panel.height - windowTop - height,
		windowLeft
	];
	// Opening the clip past the window only makes sense once the window fills
	// the panel: any earlier and it would push the surface's edges ahead of
	// the motion and over-round its corners.
	const touching = 1 - ramp(Math.max(...gaps), 0, BLEED_GATE);
	const bleed = clamp01(state.bleed) * touching * SHADOW_BLEED;
	const insets = gaps.map((gap) => gap - bleed);

	return {
		transform: `translate(${round(x)}px, ${round(y)}px)`,
		clipPath: `inset(${insets.map((inset) => `${round(inset)}px`).join(' ')} round ${round(radius + bleed)}px)`
	};
}

/** Samples `frame` across a timeline into linearly-interpolated keyframes. */
export function bake<T extends Keyframe>(
	duration: number,
	frame: (t: number) => T
): (T & { offset: number })[] {
	const steps = Math.max(2, Math.ceil(duration / FRAME_MS));
	const keyframes: (T & { offset: number })[] = [];
	for (let i = 0; i <= steps; i++) {
		const offset = i / steps;
		keyframes.push({ ...frame(offset), offset });
	}
	return keyframes;
}

type Direction = 'in' | 'out';
type Mode = 'morph' | 'pop' | 'fade';

/** A morph from one state to another, as a function of elapsed milliseconds. */
export interface MorphTransition {
	direction: Direction;
	duration: number;
	timing: Timing;
	at(ms: number): MorphState;
}

/**
 * The rest of `timing` after `elapsed` ms, renormalised to run 0 → 1. A
 * transition re-aimed with it keeps its pace (the velocity carries over) and
 * its end time, so a resize mid-flight bends the path instead of restarting
 * it, and several resizes in a row can't stretch the transition out.
 */
export function remainderOf(timing: Timing, elapsed: number): Timing {
	const start = Math.min(Math.max(elapsed / timing.duration, 0), 1);
	const done = timing.ease(start);
	const duration = timing.duration - elapsed;
	if (duration < MIN_RETARGET_MS || done >= 1 - 1e-4) {
		// Too little left to glide on: finish with a short ease-out instead.
		return { duration: MIN_RETARGET_MS, ease: cubicBezier(0.2, 0.8, 0.3, 1) };
	}
	return {
		duration,
		ease: (t) =>
			t <= 0 ? 0 : t >= 1 ? 1 : (timing.ease(start + t * (1 - start)) - done) / (1 - done)
	};
}

/** The panel at rest, fully open. */
export function openState(panel: Box, radius: number): MorphState {
	return { box: panel, radius, surface: 1, content: 1, fill: 1, bleed: 1, trigger: 0 };
}

/** The panel folded into the trigger, invisible. */
export function closedState(origin: Box, radius: number): MorphState {
	return { box: origin, radius, surface: 0, content: 0, fill: 0, bleed: 0, trigger: 1 };
}

/**
 * Opening from `from` (the trigger, or wherever an interrupted transition
 * left off) to `to`. The surface crossfades with the trigger in the first
 * beat, while it is still trigger-sized. The content fades up as it grows,
 * and the shadow is let out as it lands.
 */
export function openTransition(
	from: MorphState,
	to: MorphState,
	timing: Timing = OPEN_TIMING
): MorphTransition {
	const { duration, ease } = timing;
	// Content that is already partly visible needs less of a delay.
	const contentStart = 80 * (1 - from.content);
	const contentEnd = contentStart + 160 * (1 - from.content) + 1;
	return {
		direction: 'in',
		duration,
		timing,
		at(ms) {
			const g = ease(ms / duration);
			return {
				box: lerpBox(from.box, to.box, g),
				radius: lerp(from.radius, to.radius, g),
				surface: lerp(from.surface, to.surface, ramp(ms, 0, 90)),
				content: lerp(from.content, to.content, ramp(ms, contentStart, contentEnd)),
				fill: lerp(from.fill, to.fill, ramp(ms, 0, 160)),
				bleed: lerp(from.bleed, to.bleed, ramp(g, 0.7, 0.97)),
				trigger: lerp(from.trigger, to.trigger, ramp(ms, 0, 90))
			};
		}
	};
}

/**
 * Closing mirrors opening. Every channel follows the motion's own progress,
 * so they stay in step whatever the timing:
 * - the content stays with the shrinking panel and dissolves just before
 *   the hand-over, so no empty box travels across the screen;
 * - the shadow is tucked back in at once;
 * - the surface crossfades into the trigger while it settles onto it, rather
 *   than after it lands, so a panel narrower than its row never shows as a
 *   mismatched strip.
 */
export function closeTransition(
	from: MorphState,
	to: MorphState,
	timing: Timing = CLOSE_TIMING
): MorphTransition {
	const { duration, ease } = timing;
	return {
		direction: 'out',
		duration,
		timing,
		at(ms) {
			const g = ease(ms / duration);
			return {
				box: lerpBox(from.box, to.box, g),
				radius: lerp(from.radius, to.radius, g),
				surface: lerp(from.surface, to.surface, ramp(g, 0.62, 0.97)),
				content: lerp(from.content, to.content, ramp(g, 0.1, 0.62)),
				fill: lerp(from.fill, to.fill, ramp(g, 0.3, 0.85)),
				bleed: lerp(from.bleed, to.bleed, ramp(g, 0, 0.12)),
				trigger: lerp(from.trigger, to.trigger, ramp(g, 0.5, 0.92))
			};
		}
	};
}

/** Radii can be huge (`rounded-full`); a box can't be rounder than half its short side. */
function radiusOf(element: Element, box: Box) {
	const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
	return Math.min(radius, box.width / 2, box.height / 2);
}

/**
 * Whether `color` is fully opaque. Only a solid fill is worth growing out of:
 * a translucent one (a row's hover tint) would leave the panel see-through
 * while it crossfades to the panel's own fill.
 */
export function isOpaque(color: string) {
	if (color === 'transparent') return false;
	// `rgba(r, g, b, a)` or any modern `fn(… / a)`, with `a` a number or a percentage.
	const alpha = color.match(/^rgba\(.*,\s*([\d.]+)(%?)\s*\)$|\/\s*([\d.]+)(%?)\s*\)$/);
	if (!alpha) return true;
	const value = Number(alpha[1] ?? alpha[3]);
	const percent = (alpha[2] ?? alpha[4]) === '%';
	return (percent ? value / 100 : value) >= 0.999;
}

function toBox(rect: Box): Box {
	return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

function intersect(a: Box, b: Box): Box {
	const left = Math.max(a.left, b.left);
	const top = Math.max(a.top, b.top);
	const right = Math.min(a.left + a.width, b.left + b.width);
	const bottom = Math.min(a.top + a.height, b.top + b.height);
	return { left, top, width: Math.max(right - left, 0), height: Math.max(bottom - top, 0) };
}

/**
 * The part of `element` that is actually on screen: its box cut down by the
 * viewport and by every scrolling or clipping ancestor (a row half scrolled
 * out of a table, a row wider than its scroll container). `null` when too
 * little of it is visible to morph from.
 */
export function visibleBox(element: HTMLElement): Box | null {
	if (!element.isConnected) return null;
	let box = intersect(toBox(element.getBoundingClientRect()), {
		left: 0,
		top: 0,
		width: window.innerWidth,
		height: window.innerHeight
	});
	for (let node = element.parentElement; node; node = node.parentElement) {
		const style = getComputedStyle(node);
		if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
			box = intersect(box, toBox(node.getBoundingClientRect()));
		}
		// Nothing above a fixed ancestor scrolls it.
		if (style.position === 'fixed') break;
	}
	return box.width >= MIN_ORIGIN && box.height >= MIN_ORIGIN ? box : null;
}

function prefersReducedMotion() {
	return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

type Phase = 'closed' | 'opening' | 'open' | 'closing';

export interface MorphTargets {
	panel: HTMLElement;
	trigger: HTMLElement | null;
}

interface RunningMorph {
	transition: MorphTransition;
	/** The trigger the morph comes from or goes back to. */
	trigger: HTMLElement;
	/** Where the panel was laid out when the keyframes were baked. */
	panel: Box;
	/** The trigger's fill, when it has one worth growing out of. */
	triggerFill: string | null;
	panelFill: string;
	triggerRadius: number;
	panelRadius: number;
}

/**
 * Drives the open/close transitions of one dialog panel.
 *
 * `enter` / `exit` are idempotent for the current phase, so they can be called
 * from a reactive effect whenever the open state or elements change. Closing
 * animations are registered on the panel synchronously, which is what the
 * bits-ui presence manager waits on before unmounting it. It re-checks when
 * an animation is cancelled, so restarting mid-close is safe.
 */
export class DialogMorph {
	#phase: Phase = 'closed';
	#panel: HTMLElement | null = null;
	#mode: Mode = 'morph';
	/** Panel/content tracks of the running (or last closing) transition. */
	#animations: Animation[] = [];
	/**
	 * The trigger's fade. It outlives an opening transition on purpose: its
	 * forward fill is what keeps the trigger hidden while the dialog is open.
	 */
	#triggerFade: Animation | null = null;
	/** The running morph, kept so it can be sampled and continued from any frame. */
	#morph: RunningMorph | null = null;
	#resizeObserver: ResizeObserver | null = null;
	/** Bumped on every transition so stale `finished` callbacks are ignored. */
	#run = 0;

	get phase() {
		return this.#phase;
	}

	enter({ panel, trigger }: MorphTargets) {
		if (panel !== this.#panel) this.#reset(panel);
		if (this.#phase === 'opening' || this.#phase === 'open') return;
		this.#start('opening', trigger);
	}

	exit({ panel, trigger }: MorphTargets) {
		// A panel this controller never opened has nothing to reverse.
		if (panel !== this.#panel) return;
		if (this.#phase === 'closed' || this.#phase === 'closing') return;
		this.#start('closing', trigger);
	}

	destroy() {
		this.#reset(null);
	}

	#start(phase: 'opening' | 'closing', trigger: HTMLElement | null) {
		const panel = this.#panel!;
		const midFlight = this.#phase === 'opening' || this.#phase === 'closing';
		this.#phase = phase;

		if (typeof panel.animate !== 'function') {
			this.#phase = phase === 'opening' ? 'open' : 'closed';
			return;
		}

		if (midFlight && this.#morph) {
			this.#continueMorph(phase);
			return;
		}
		if (midFlight) {
			// Pop and fade are symmetric two-keyframe tweens: running them
			// backwards from where they are is exactly the turn-around.
			panel.setAttribute(MORPH_ATTR, `${this.#mode}-${phase === 'opening' ? 'in' : 'out'}`);
			for (const animation of this.#animations) animation.reverse();
			this.#settle();
			return;
		}

		// Cancel what is left (the trigger's hiding fade, a finished closing
		// fill) before measuring, so nothing reads mid-animation styles.
		this.#clear();
		if (prefersReducedMotion()) return this.#playSimple(phase, 'fade');

		const origin = trigger ? visibleBox(trigger) : null;
		const panelBox = toBox(panel.getBoundingClientRect());
		if (!trigger || !origin || panelBox.width === 0 || panelBox.height === 0) {
			return this.#playSimple(phase, 'pop');
		}

		const triggerFill = getComputedStyle(trigger).backgroundColor;
		const triggerRadius = radiusOf(trigger, origin);
		const panelRadius = radiusOf(panel, panelBox);
		const opened = openState(panelBox, panelRadius);
		const closed = closedState(origin, triggerRadius);
		this.#playMorph({
			transition:
				phase === 'opening' ? openTransition(closed, opened) : closeTransition(opened, closed),
			trigger,
			panel: panelBox,
			triggerFill: isOpaque(triggerFill) ? triggerFill : null,
			panelFill: getComputedStyle(panel).backgroundColor,
			triggerRadius,
			panelRadius
		});
	}

	/**
	 * Re-aims the running morph from its current frame: towards the other end
	 * when the direction flips, or towards the panel's new box when its size
	 * changed mid-flight.
	 */
	#continueMorph(phase: 'opening' | 'closing', resized = false) {
		const previous = this.#morph!;
		const { duration } = previous.transition;
		const elapsed = Math.min(Number(this.#animations[0]?.currentTime ?? duration), duration);
		const current = previous.transition.at(elapsed);

		// Drop the old keyframes before measuring, so the panel's layout box is
		// read without the morph's transform. All of this happens in one task,
		// so the bare panel is never painted.
		this.#clear();
		const panelBox = toBox(this.#panel!.getBoundingClientRect());
		// A resize keeps the direction: carry on along the same timeline. A
		// turn-around starts the other direction's timing afresh.
		const timing = (fresh: Timing) =>
			resized ? remainderOf(previous.transition.timing, elapsed) : fresh;

		let transition: MorphTransition;
		if (phase === 'opening') {
			transition = openTransition(
				current,
				openState(panelBox, previous.panelRadius),
				timing(OPEN_TIMING)
			);
		} else {
			// Fold back into the trigger if it's still on screen; otherwise fade
			// out where the surface is, leaving the trigger as it is.
			const origin = visibleBox(previous.trigger);
			const target = origin
				? closedState(origin, previous.triggerRadius)
				: { ...closedState(current.box, current.radius), trigger: current.trigger };
			transition = closeTransition(current, target, timing(CLOSE_TIMING));
		}
		this.#playMorph({ ...previous, transition, panel: panelBox });
	}

	#playMorph(morph: RunningMorph) {
		const panel = this.#panel!;
		const { transition } = morph;
		const { duration } = transition;
		const options: KeyframeAnimationOptions = { duration, easing: 'linear', fill: 'both' };
		const content = panel.querySelector<HTMLElement>(`[${MORPH_CONTENT_ATTR}]`);

		this.#mode = 'morph';
		this.#morph = morph;
		panel.setAttribute(MORPH_ATTR, `morph-${transition.direction}`);

		const states = bake(duration, (t) => ({ ms: t * duration }));
		const panelTrack: Keyframe[] = [];
		const contentTrack: Keyframe[] = [];
		const triggerTrack: Keyframe[] = [];
		for (const { offset, ms } of states) {
			const state = transition.at(ms);
			const styles = morphStyles(state, morph.panel);
			// One track for position, clip and surface: the clip can't run on the
			// compositor, and splitting it from the transform would let the two
			// drift apart (the window travelling without resizing) whenever the
			// main thread is busy, as it is while the page reacts to the dialog
			// closing. Together they always move in step.
			const frame: Keyframe = {
				offset,
				transform: styles.transform,
				clipPath: styles.clipPath,
				opacity: round(state.surface)
			};
			if (morph.triggerFill) {
				// Start from the trigger's own fill, so the surface reads as the
				// trigger growing rather than a new box appearing on top of it.
				const percent = round(clamp01(state.fill) * 100);
				frame.backgroundColor = `color-mix(in srgb, ${morph.panelFill} ${percent}%, ${morph.triggerFill})`;
			}
			panelTrack.push(frame);
			contentTrack.push({ offset, opacity: round(state.content) });
			triggerTrack.push({ offset, opacity: round(state.trigger) });
		}

		this.#animations = [panel.animate(panelTrack, options)];
		if (content) this.#animations.push(content.animate(contentTrack, options));
		this.#triggerFade = morph.trigger.isConnected
			? morph.trigger.animate(triggerTrack, options)
			: null;
		this.#settle();
	}

	/** Pop (no usable trigger) or fade (reduced motion), in place. */
	#playSimple(phase: 'opening' | 'closing', mode: 'pop' | 'fade') {
		const panel = this.#panel!;
		const opening = phase === 'opening';
		const hidden =
			mode === 'pop' ? { opacity: 0, transform: 'translateY(8px) scale(0.96)' } : { opacity: 0 };
		const shown = mode === 'pop' ? { opacity: 1, transform: 'none' } : { opacity: 1 };
		const options: KeyframeAnimationOptions =
			mode === 'pop'
				? {
						duration: opening ? 260 : 160,
						easing: opening ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'cubic-bezier(0.4, 0, 1, 1)',
						fill: 'both'
					}
				: { duration: opening ? 150 : 120, easing: 'ease-out', fill: 'both' };

		this.#mode = mode;
		this.#morph = null;
		panel.setAttribute(MORPH_ATTR, `${mode}-${opening ? 'in' : 'out'}`);
		this.#animations = [panel.animate(opening ? [hidden, shown] : [shown, hidden], options)];
		this.#settle();
	}

	/** The panel changed size (content loading in, say): re-aim a running morph at its new box. */
	#onResize = () => {
		const panel = this.#panel;
		const morph = this.#morph;
		if (!panel || !morph) return;
		if (this.#phase !== 'opening' && this.#phase !== 'closing') return;
		// offset* ignore transforms; only a change of size matters here.
		const width = panel.offsetWidth;
		const height = panel.offsetHeight;
		if (Math.abs(width - morph.panel.width) < 1 && Math.abs(height - morph.panel.height) < 1) {
			return;
		}
		this.#continueMorph(this.#phase, true);
	};

	#settle() {
		const run = ++this.#run;
		const all = this.#triggerFade ? [...this.#animations, this.#triggerFade] : this.#animations;
		Promise.all(all.map((animation) => animation.finished)).then(
			() => {
				if (run === this.#run) this.#finish();
			},
			() => {
				// Cancelled: whoever cancelled it owns the next state.
			}
		);
	}

	#finish() {
		this.#panel?.removeAttribute(MORPH_ATTR);
		this.#morph = null;
		if (this.#phase === 'opening') {
			// Final keyframes equal the resting styles (the clip has opened past
			// the shadow), so dropping them is invisible and leaves no filled
			// animations on an open dialog.
			for (const animation of this.#animations) animation.cancel();
			this.#animations = [];
			this.#phase = 'open';
		} else {
			// Leave the closing fill in place: the panel is about to unmount and
			// cancelling here could flash it at full size for a frame.
			this.#triggerFade?.cancel();
			this.#triggerFade = null;
			this.#phase = 'closed';
		}
	}

	/** Cancels every track, the trigger's included. */
	#clear() {
		this.#run++;
		for (const animation of this.#animations) animation.cancel();
		this.#triggerFade?.cancel();
		this.#animations = [];
		this.#triggerFade = null;
	}

	#reset(panel: HTMLElement | null) {
		this.#clear();
		this.#resizeObserver?.disconnect();
		this.#resizeObserver = null;
		this.#panel?.removeAttribute(MORPH_ATTR);
		this.#panel = panel;
		this.#morph = null;
		this.#phase = 'closed';
		if (panel && typeof ResizeObserver === 'function') {
			this.#resizeObserver = new ResizeObserver(this.#onResize);
			this.#resizeObserver.observe(panel);
		}
	}
}
