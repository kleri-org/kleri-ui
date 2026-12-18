import { describe, expect, it } from 'vitest';
import {
	clampCropRect,
	initialCropRect,
	isCroppableImageFile,
	isCroppableImageName,
	moveCropRect,
	resizeCropRect,
	toPixelCropRect
} from './crop-utils.js';

describe('initialCropRect', () => {
	it('starts a free crop as the whole image', () => {
		expect(initialCropRect(800, 600)).toEqual({ x: 0, y: 0, width: 800, height: 600 });
	});

	it('fits the largest centred square for a fixed ratio', () => {
		expect(initialCropRect(800, 600, 1)).toEqual({ x: 100, y: 0, width: 600, height: 600 });
		expect(initialCropRect(600, 800, 1)).toEqual({ x: 0, y: 100, width: 600, height: 600 });
	});

	it('fits a wide ratio to the image bounds', () => {
		expect(initialCropRect(400, 400, 2)).toEqual({ x: 0, y: 100, width: 400, height: 200 });
	});

	it('ignores an invalid ratio', () => {
		expect(initialCropRect(800, 600, 0)).toEqual({ x: 0, y: 0, width: 800, height: 600 });
		expect(initialCropRect(800, 600, Number.NaN)).toEqual({
			x: 0,
			y: 0,
			width: 800,
			height: 600
		});
	});
});

describe('moveCropRect', () => {
	it('moves inside the image and clamps at the edges', () => {
		const rect = { x: 10, y: 20, width: 100, height: 50 };
		expect(moveCropRect(rect, 25, 10, 800, 600)).toEqual({
			x: 35,
			y: 30,
			width: 100,
			height: 50
		});
		expect(moveCropRect(rect, -100, -100, 800, 600)).toEqual({
			x: 0,
			y: 0,
			width: 100,
			height: 50
		});
		expect(moveCropRect(rect, 1000, 1000, 800, 600)).toEqual({
			x: 700,
			y: 550,
			width: 100,
			height: 50
		});
	});
});

describe('resizeCropRect (free)', () => {
	it('moves the dragged edges independently', () => {
		const rect = { x: 100, y: 100, width: 200, height: 100 };
		expect(resizeCropRect(rect, 'se', 50, 25, 800, 600)).toEqual({
			x: 100,
			y: 100,
			width: 250,
			height: 125
		});
		expect(resizeCropRect(rect, 'nw', 20, 10, 800, 600)).toEqual({
			x: 120,
			y: 110,
			width: 180,
			height: 90
		});
	});

	it('clamps edges at the image bounds and minimum size', () => {
		const rect = { x: 10, y: 10, width: 20, height: 20 };
		expect(resizeCropRect(rect, 'w', 100, 0, 800, 600)).toEqual({
			x: 22,
			y: 10,
			width: 8,
			height: 20
		});
		expect(resizeCropRect(rect, 'nw', -100, -100, 800, 600)).toEqual({
			x: 0,
			y: 0,
			width: 30,
			height: 30
		});
		expect(resizeCropRect(rect, 'se', 1000, 1000, 800, 600)).toEqual({
			x: 10,
			y: 10,
			width: 790,
			height: 590
		});
	});
});

describe('resizeCropRect (fixed ratio)', () => {
	it('keeps a square anchored at the opposite corner', () => {
		const rect = { x: 100, y: 100, width: 200, height: 200 };
		const next = resizeCropRect(rect, 'se', 50, 0, 800, 600, 1);
		expect(next).toEqual({ x: 100, y: 100, width: 250, height: 250 });

		const northWest = resizeCropRect(rect, 'nw', -50, 0, 800, 600, 1);
		expect(northWest).toEqual({ x: 50, y: 50, width: 250, height: 250 });
	});

	it('follows the vertical movement when it is larger', () => {
		const rect = { x: 100, y: 100, width: 200, height: 200 };
		expect(resizeCropRect(rect, 'se', 0, 100, 800, 600, 1)).toEqual({
			x: 100,
			y: 100,
			width: 300,
			height: 300
		});
	});

	it('clamps without breaking the ratio at the image bounds', () => {
		const rect = { x: 100, y: 100, width: 200, height: 200 };
		const next = resizeCropRect(rect, 'se', 1000, 1000, 800, 600, 1);
		expect(next).toEqual({ x: 100, y: 100, width: 500, height: 500 });
	});

	it('stays valid when the image is smaller than the minimum', () => {
		const rect = initialCropRect(4, 4, 1);
		expect(resizeCropRect(rect, 'se', -100, -100, 4, 4, 1)).toEqual({
			x: 0,
			y: 0,
			width: 4,
			height: 4
		});
	});
});

describe('toPixelCropRect and clampCropRect', () => {
	it('rounds to whole pixels inside the image', () => {
		expect(toPixelCropRect({ x: 10.4, y: 20.6, width: 100.5, height: 50.2 }, 800, 600)).toEqual({
			x: 10,
			y: 21,
			width: 101,
			height: 50
		});
		expect(toPixelCropRect({ x: 790, y: 590, width: 100, height: 100 }, 800, 600)).toEqual({
			x: 790,
			y: 590,
			width: 10,
			height: 10
		});
	});

	it('clamps a rectangle inside the bounds', () => {
		expect(clampCropRect({ x: -20, y: 700, width: 100, height: 100 }, 800, 600)).toEqual({
			x: 0,
			y: 500,
			width: 100,
			height: 100
		});
	});
});

describe('croppable image detection', () => {
	it('accepts raster uploads by path and by File', () => {
		for (const name of ['photo.png', 'photo.JPG', 'photo.jpeg', 'logo.webp']) {
			expect(isCroppableImageName(name)).toBe(true);
		}
		expect(isCroppableImageFile(new File(['x'], 'photo.jpg', { type: 'image/jpeg' }))).toBe(true);
		expect(isCroppableImageFile(new File(['x'], 'logo.webp', { type: '' }))).toBe(true);
	});

	it('leaves SVG and GIF to pass through uncropped', () => {
		expect(isCroppableImageName('logo.svg')).toBe(false);
		expect(isCroppableImageName('anim.gif')).toBe(false);
		expect(isCroppableImageFile(new File(['x'], 'logo.svg', { type: 'image/svg+xml' }))).toBe(
			false
		);
	});
});
