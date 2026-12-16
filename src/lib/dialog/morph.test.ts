import { describe, expect, it } from 'vitest';
import {
	bake,
	CLOSE_TIMING,
	closedState,
	closeTransition,
	cubicBezier,
	isOpaque,
	morphStyles,
	OPEN_TIMING,
	openState,
	openTransition,
	ramp,
	remainderOf,
	SHADOW_BLEED,
	spring,
	type Box
} from './morph.js';

const numbers = (css: string) => css.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number);

/** The on-screen box a panel at `panel` shows for the given styles. */
function visibleWindow(styles: { transform: string; clipPath: string }, panel: Box) {
	const [x, y] = numbers(styles.transform);
	const [top, right, bottom, left, radius] = numbers(styles.clipPath);
	return {
		left: panel.left + x + left,
		top: panel.top + y + top,
		width: panel.width - left - right,
		height: panel.height - top - bottom,
		radius
	};
}

describe('spring', () => {
	it('runs from exactly 0 to exactly 1', () => {
		const { ease } = spring(0.3, 0.12);
		expect(ease(0)).toBe(0);
		expect(ease(1)).toBe(1);
	});

	it('settles within its duration and does most of the motion early', () => {
		const { duration, ease } = spring(0.3, 0.12);
		expect(duration).toBeGreaterThan(200);
		expect(duration).toBeLessThan(500);
		expect(Math.abs(1 - ease(0.99))).toBeLessThan(0.002);
		// Snappy: past 90% of the distance well before half the timeline.
		expect(ease(0.45)).toBeGreaterThan(0.9);
	});

	it('overshoots only slightly with a small bounce, and not at all with none', () => {
		const bouncy = spring(0.3, 0.12);
		const critical = spring(0.3, 0);
		let bouncyPeak = 0;
		let criticalPeak = 0;
		for (let t = 0; t <= 1; t += 0.001) {
			bouncyPeak = Math.max(bouncyPeak, bouncy.ease(t));
			criticalPeak = Math.max(criticalPeak, critical.ease(t));
		}
		expect(bouncyPeak).toBeGreaterThan(1);
		expect(bouncyPeak).toBeLessThan(1.01);
		expect(criticalPeak).toBeLessThanOrEqual(1);
	});
});

describe('cubicBezier', () => {
	it('matches the endpoints and is monotonic', () => {
		const ease = cubicBezier(0.32, 0.72, 0, 1);
		expect(ease(0)).toBe(0);
		expect(ease(1)).toBe(1);
		let previous = 0;
		for (let t = 0.01; t <= 1; t += 0.01) {
			const value = ease(t);
			expect(value).toBeGreaterThanOrEqual(previous);
			previous = value;
		}
	});

	it('reproduces linear and ease-out shapes', () => {
		const linear = cubicBezier(0, 0, 1, 1);
		expect(linear(0.3)).toBeCloseTo(0.3, 4);
		const easeOut = cubicBezier(0, 0, 0.58, 1);
		expect(easeOut(0.5)).toBeGreaterThan(0.5);
	});
});

describe('ramp', () => {
	it('clamps outside its window and is linear inside', () => {
		expect(ramp(0, 10, 20)).toBe(0);
		expect(ramp(15, 10, 20)).toBe(0.5);
		expect(ramp(30, 10, 20)).toBe(1);
	});
});

describe('morphStyles', () => {
	const trigger: Box = { left: 40, top: 500, width: 200, height: 40 };
	const panel: Box = { left: 300, top: 200, width: 600, height: 400 };

	it('shows exactly the trigger at the closed end, without scaling', () => {
		const styles = morphStyles(closedState(trigger, 8), panel);
		expect(styles.transform).not.toContain('scale');
		const window = visibleWindow(styles, panel);
		expect(window.left).toBeCloseTo(trigger.left);
		expect(window.top).toBeCloseTo(trigger.top);
		expect(window.width).toBeCloseTo(trigger.width);
		expect(window.height).toBeCloseTo(trigger.height);
		expect(window.radius).toBeCloseTo(8);
	});

	it('rests untransformed at the open end, with the clip opened past the shadow', () => {
		const styles = morphStyles(openState(panel, 14), panel);
		expect(styles.transform).toBe('translate(0px, 0px)');
		expect(numbers(styles.clipPath)).toEqual([
			-SHADOW_BLEED,
			-SHADOW_BLEED,
			-SHADOW_BLEED,
			-SHADOW_BLEED,
			14 + SHADOW_BLEED
		]);
	});

	it('caps a surface bigger than the panel (a wide table row) around its centre', () => {
		const row: Box = { left: 100, top: 300, width: 1000, height: 44 };
		const window = visibleWindow(morphStyles(closedState(row, 0), panel), panel);
		expect(window.width).toBeCloseTo(panel.width);
		expect(window.height).toBeCloseTo(row.height);
		expect(window.left + window.width / 2).toBeCloseTo(row.left + row.width / 2);
		expect(window.top).toBeCloseTo(row.top);
	});

	it('lets the shadow out only once the window fills the panel', () => {
		const almost = { ...openState(panel, 14), box: { ...panel, height: panel.height - 40 } };
		const [top, right, bottom, left, radius] = numbers(morphStyles(almost, panel).clipPath);
		expect([top, right, bottom, left]).toEqual([0, 0, 40, 0]);
		expect(radius).toBe(14);
	});

	it('keeps the radius within half the short side', () => {
		const window = visibleWindow(morphStyles(closedState(trigger, 999), panel), panel);
		expect(window.radius).toBeCloseTo(trigger.height / 2);
	});
});

describe('transitions', () => {
	const trigger: Box = { left: 40, top: 500, width: 200, height: 40 };
	const panel: Box = { left: 300, top: 200, width: 600, height: 400 };
	const opened = openState(panel, 14);
	const closed = closedState(trigger, 8);

	it('open from the closed state and land on the open state', () => {
		const open = openTransition(closed, opened);
		expect(open.at(0)).toEqual(closed);
		expect(open.at(open.duration)).toEqual(opened);
	});

	it('close from the open state and land on the closed state', () => {
		const close = closeTransition(opened, closed);
		expect(close.at(0)).toEqual(opened);
		expect(close.at(close.duration)).toEqual(closed);
	});

	it('continue from an interrupted frame without a jump', () => {
		const open = openTransition(closed, opened);
		const midway = open.at(120);
		const back = closeTransition(midway, closed);
		expect(back.at(0)).toEqual(midway);
		const again = openTransition(back.at(100), opened);
		expect(again.at(0)).toEqual(back.at(100));
	});

	it('never overshoot the open box', () => {
		const open = openTransition(closed, opened);
		for (let ms = 0; ms <= open.duration; ms += 5) {
			const { box } = open.at(ms);
			expect(box.width).toBeLessThanOrEqual(panel.width + 1e-6);
			expect(box.height).toBeLessThanOrEqual(panel.height + 1e-6);
		}
	});
});

describe('remainderOf', () => {
	it('runs 0 → 1 over what is left of the original timeline', () => {
		const rest = remainderOf(OPEN_TIMING, 100);
		expect(rest.duration).toBe(OPEN_TIMING.duration - 100);
		expect(rest.ease(0)).toBe(0);
		expect(rest.ease(1)).toBe(1);
	});

	it('carries the velocity over instead of restarting from rest', () => {
		const elapsed = 100;
		const rest = remainderOf(OPEN_TIMING, elapsed);
		const dt = 1e-4;
		const before =
			(OPEN_TIMING.ease(elapsed / OPEN_TIMING.duration) -
				OPEN_TIMING.ease(elapsed / OPEN_TIMING.duration - dt)) /
			(dt * OPEN_TIMING.duration);
		const done = OPEN_TIMING.ease(elapsed / OPEN_TIMING.duration);
		// Per-ms speed of the remainder, scaled back to the original distance.
		const after = ((rest.ease(dt) - rest.ease(0)) / (dt * rest.duration)) * (1 - done);
		expect(after).toBeCloseTo(before, 4);
	});

	it('finishes with a short glide when almost nothing is left', () => {
		const rest = remainderOf(OPEN_TIMING, OPEN_TIMING.duration - 10);
		expect(rest.duration).toBeGreaterThanOrEqual(150);
		expect(rest.ease(1)).toBe(1);
	});
});

describe('closing channels', () => {
	const panel: Box = { left: 300, top: 200, width: 600, height: 400 };
	const close = closeTransition(
		openState(panel, 14),
		closedState({ left: 40, top: 500, width: 900, height: 44 }, 0)
	);

	it('dissolve the content early and hand over to the trigger while settling', () => {
		const at = (share: number) => close.at(close.duration * share);
		expect(at(0.5).content).toBe(0);
		expect(at(1).surface).toBe(0);
		expect(at(1).trigger).toBe(1);
		// The trigger is mostly back before the timeline ends.
		expect(at(0.8).trigger).toBeGreaterThan(0.7);
	});
});

describe('isOpaque', () => {
	it('accepts solid fills and rejects translucent ones', () => {
		expect(isOpaque('rgb(10, 20, 30)')).toBe(true);
		expect(isOpaque('oklch(0.7 0.1 180)')).toBe(true);
		expect(isOpaque('rgba(10, 20, 30, 1)')).toBe(true);
		expect(isOpaque('transparent')).toBe(false);
		expect(isOpaque('rgba(0, 0, 0, 0)')).toBe(false);
		expect(isOpaque('rgba(10, 20, 30, 0.5)')).toBe(false);
		expect(isOpaque('oklch(0.7 0.1 180 / 0.5)')).toBe(false);
		expect(isOpaque('color(srgb 1 1 1 / 50%)')).toBe(false);
	});
});

describe('bake', () => {
	it('samples roughly one keyframe per 60Hz frame with increasing offsets from 0 to 1', () => {
		const keyframes = bake(OPEN_TIMING.duration, (t) => ({ opacity: t }));
		expect(keyframes.length).toBeGreaterThanOrEqual(Math.ceil(OPEN_TIMING.duration / (1000 / 60)));
		expect(keyframes[0].offset).toBe(0);
		expect(keyframes.at(-1)!.offset).toBe(1);
		for (let i = 1; i < keyframes.length; i++) {
			expect(keyframes[i].offset).toBeGreaterThan(keyframes[i - 1].offset);
		}
	});
});

describe('timings', () => {
	it('keep both directions snappy', () => {
		// The open spring's tail is a sub-pixel settle; the travel itself is short.
		expect(OPEN_TIMING.ease(250 / OPEN_TIMING.duration)).toBeGreaterThan(0.9);
		expect(OPEN_TIMING.duration).toBeLessThan(650);
		expect(CLOSE_TIMING.duration).toBeLessThanOrEqual(340);
	});

	it('close eases out of rest and lands without overshoot', () => {
		const { ease } = CLOSE_TIMING;
		// Gentle start: the first tenth of the time covers little of the distance.
		expect(ease(0.1)).toBeLessThan(0.15);
		let previous = 0;
		for (let t = 0.01; t <= 1; t += 0.01) {
			expect(ease(t)).toBeGreaterThanOrEqual(previous);
			expect(ease(t)).toBeLessThanOrEqual(1);
			previous = ease(t);
		}
		expect(ease(1)).toBe(1);
	});
});
