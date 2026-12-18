import type { CropRect } from './crop-utils.js';

/**
 * Crop a browser `File` to `rect` (natural pixels) with a canvas and return a
 * new `File` with the same base name. PNG/WebP output stays PNG so
 * transparency survives; JPEG stays JPEG.
 */
export async function cropImageFile(file: File, rect: CropRect): Promise<File> {
	const url = URL.createObjectURL(file);
	try {
		const image = new Image();
		image.src = url;
		await image.decode();

		const canvas = document.createElement('canvas');
		canvas.width = Math.max(1, Math.round(rect.width));
		canvas.height = Math.max(1, Math.round(rect.height));
		const context = canvas.getContext('2d');
		if (!context) throw new Error('Canvas is not available in this browser.');

		context.drawImage(
			image,
			rect.x,
			rect.y,
			rect.width,
			rect.height,
			0,
			0,
			rect.width,
			rect.height
		);

		const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
		const { promise, resolve } = Promise.withResolvers<Blob | null>();
		canvas.toBlob(resolve, type, 0.92);
		const blob = await promise;
		if (!blob) throw new Error('That image could not be cropped.');

		const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
		return new File([blob], `${baseName}${type === 'image/jpeg' ? '.jpg' : '.png'}`, {
			type,
			lastModified: Date.now()
		});
	} finally {
		URL.revokeObjectURL(url);
	}
}
