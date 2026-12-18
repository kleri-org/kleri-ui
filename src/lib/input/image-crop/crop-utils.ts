// ---------------------------------------------------------------------------
// Image crop geometry and shared crop options
// ---------------------------------------------------------------------------

/** A crop rectangle in natural image pixels. */
export interface CropRect {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Which edge or corner of the crop rectangle is being dragged. */
export type CropHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

/** Options for the `crop` prop on the dropzones and the crop dialog. */
export interface ImageCropOptions {
	/**
	 * Fixed width / height ratio, e.g. `1` for a square avatar crop. Omit for
	 * a free-form crop.
	 */
	aspectRatio?: number;
	/** Mask shape drawn over the image. `circle` pairs with a `1` ratio. */
	shape?: 'rect' | 'circle';
	/** Dialog title. @default "Crop image" */
	title?: string;
	/** Optional line under the title. */
	description?: string;
	/** Label of the primary action. @default "Apply crop" */
	confirmLabel?: string;
}

/** Smallest crop side, in natural image pixels, when the image allows it. */
export const MIN_CROP_SIZE = 8;

/**
 * Image formats the native cropper can decode and re-encode. SVG is a vector
 * document and GIF may be animated, so both are accepted untouched.
 */
export const CROPPABLE_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;

/** Whether a file path or name is a raster format the cropper handles. */
export function isCroppableImageName(name: string): boolean {
	const lower = name.toLowerCase();
	return CROPPABLE_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/** Whether a browser `File` is a raster format the cropper handles. */
export function isCroppableImageFile(file: File): boolean {
	if (file.type === 'image/png' || file.type === 'image/jpeg' || file.type === 'image/webp') {
		return true;
	}
	return isCroppableImageName(file.name);
}

function normalizeAspect(aspectRatio?: number | null): number | null {
	if (typeof aspectRatio !== 'number' || !Number.isFinite(aspectRatio) || aspectRatio <= 0) {
		return null;
	}
	return aspectRatio;
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

/**
 * The starting selection: the whole image for a free crop, or the largest
 * centred rectangle of the requested ratio for a fixed crop.
 */
export function initialCropRect(width: number, height: number, aspectRatio?: number): CropRect {
	if (width <= 0 || height <= 0) return { x: 0, y: 0, width: 0, height: 0 };

	const aspect = normalizeAspect(aspectRatio);
	if (!aspect) return { x: 0, y: 0, width, height };

	let w = width;
	let h = w / aspect;
	if (h > height) {
		h = height;
		w = h * aspect;
	}
	return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
}

/** Clamp a rectangle inside `0..width` × `0..height`, keeping a minimum side. */
export function clampCropRect(rect: CropRect, width: number, height: number): CropRect {
	const minW = Math.min(MIN_CROP_SIZE, width);
	const minH = Math.min(MIN_CROP_SIZE, height);
	const w = clamp(rect.width, minW, width);
	const h = clamp(rect.height, minH, height);
	return {
		x: clamp(rect.x, 0, Math.max(0, width - w)),
		y: clamp(rect.y, 0, Math.max(0, height - h)),
		width: w,
		height: h
	};
}

/** Move a crop rectangle by a natural-pixel delta, staying inside the image. */
export function moveCropRect(
	rect: CropRect,
	dx: number,
	dy: number,
	width: number,
	height: number
): CropRect {
	return {
		...rect,
		x: clamp(rect.x + dx, 0, Math.max(0, width - rect.width)),
		y: clamp(rect.y + dy, 0, Math.max(0, height - rect.height))
	};
}

/**
 * Resize a crop rectangle from `handle` by a natural-pixel delta.
 *
 * A free crop moves the dragged edges independently. With an `aspectRatio`
 * only corners resize, the opposite corner stays anchored, and the ratio is
 * kept while staying inside the image.
 */
export function resizeCropRect(
	rect: CropRect,
	handle: CropHandle,
	dx: number,
	dy: number,
	width: number,
	height: number,
	aspectRatio?: number
): CropRect {
	const aspect = normalizeAspect(aspectRatio);
	if (aspect) return resizeWithAspect(rect, handle, dx, dy, width, height, aspect);

	const minW = Math.min(MIN_CROP_SIZE, width);
	const minH = Math.min(MIN_CROP_SIZE, height);
	let left = rect.x;
	let right = rect.x + rect.width;
	let top = rect.y;
	let bottom = rect.y + rect.height;

	if (handle.includes('w')) left = clamp(left + dx, 0, right - minW);
	if (handle.includes('e')) right = clamp(right + dx, left + minW, width);
	if (handle.includes('n')) top = clamp(top + dy, 0, bottom - minH);
	if (handle.includes('s')) bottom = clamp(bottom + dy, top + minH, height);

	return { x: left, y: top, width: right - left, height: bottom - top };
}

function resizeWithAspect(
	rect: CropRect,
	handle: CropHandle,
	dx: number,
	dy: number,
	width: number,
	height: number,
	aspect: number
): CropRect {
	const horizontal = handle.includes('e') || handle.includes('w');
	const vertical = handle.includes('n') || handle.includes('s');
	if (!horizontal || !vertical) return rect;

	const growsRight = handle.includes('e');
	const growsDown = handle.includes('s');
	// Anchor the corner opposite the dragged one.
	const anchorX = growsRight ? rect.x : rect.x + rect.width;
	const anchorY = growsDown ? rect.y : rect.y + rect.height;
	const availableW = growsRight ? width - anchorX : anchorX;
	const availableH = growsDown ? height - anchorY : anchorY;
	const maxW = Math.min(availableW, availableH * aspect);
	if (maxW <= 0) return rect;

	const minW = Math.min(Math.max(MIN_CROP_SIZE, MIN_CROP_SIZE * aspect), maxW);

	const widthDelta = growsRight ? dx : -dx;
	const heightDelta = growsDown ? dy : -dy;
	// Follow whichever axis the pointer moved more; the other follows the ratio.
	let nextW =
		Math.abs(widthDelta) >= Math.abs(heightDelta * aspect)
			? rect.width + widthDelta
			: rect.width + heightDelta * aspect;
	nextW = clamp(nextW, minW, maxW);
	const nextH = nextW / aspect;

	return {
		x: growsRight ? anchorX : anchorX - nextW,
		y: growsDown ? anchorY : anchorY - nextH,
		width: nextW,
		height: nextH
	};
}

/** Round a crop rectangle to whole natural pixels inside the image. */
export function toPixelCropRect(rect: CropRect, width: number, height: number): CropRect {
	if (width <= 0 || height <= 0) return { x: 0, y: 0, width: 0, height: 0 };
	const left = clamp(Math.round(rect.x), 0, width - 1);
	const top = clamp(Math.round(rect.y), 0, height - 1);
	const right = clamp(Math.round(rect.x + rect.width), left + 1, width);
	const bottom = clamp(Math.round(rect.y + rect.height), top + 1, height);
	return { x: left, y: top, width: right - left, height: bottom - top };
}
