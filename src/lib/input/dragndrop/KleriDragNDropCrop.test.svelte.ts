import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import KleriDragNDrop from './KleriDragNDrop.svelte';

const mocks = vi.hoisted(() => ({
	cropImageFile: vi.fn()
}));

vi.mock('../image-crop/crop-file.js', () => ({ cropImageFile: mocks.cropImageFile }));

beforeAll(() => {
	const proto = Element.prototype as unknown as Record<string, unknown>;
	if (typeof proto['animate'] !== 'function') {
		proto['animate'] = () => ({
			finished: Promise.resolve(),
			cancel() {},
			finish() {},
			play() {},
			pause() {}
		});
	}
	const cancelAnimation = Animation.prototype.cancel;
	Animation.prototype.cancel = function cancelWithHandledFinished(this: Animation) {
		void this.finished.catch(() => {});
		cancelAnimation.call(this);
	};
	URL.createObjectURL = vi.fn(() => 'blob:mock-image-url');
	URL.revokeObjectURL = vi.fn();
});

function makeDataTransfer(files: File[]): DataTransfer {
	const transfer = new DataTransfer();
	for (const file of files) {
		transfer.items.add(file);
	}
	return transfer;
}

function loadPreview(width: number, height: number) {
	const image = document.querySelector('img[alt="Selected image to crop"]') as HTMLImageElement;
	Object.defineProperty(image, 'naturalWidth', { configurable: true, value: width });
	Object.defineProperty(image, 'naturalHeight', { configurable: true, value: height });
	image.dispatchEvent(new Event('load'));
}

describe('KleriDragNDrop (web) image crop', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => cleanup());

	it('opens the cropper for a dropped photo and emits the cropped file', async () => {
		const onDrop = vi.fn();
		const cropped = new File(['cropped'], 'photo.png', { type: 'image/png' });
		mocks.cropImageFile.mockResolvedValue(cropped);
		const { container } = render(KleriDragNDrop, {
			props: {
				allowedTypes: ['image'],
				multiple: false,
				crop: { aspectRatio: 1, title: 'Crop photo' },
				onDrop
			}
		});
		const zone = within(container).getByLabelText('Upload files');
		const photo = new File(['photo'], 'photo.png', { type: 'image/png' });
		await fireEvent.drop(zone, { dataTransfer: makeDataTransfer([photo]) });

		expect(await screen.findByRole('dialog')).toBeInTheDocument();
		expect(onDrop).not.toHaveBeenCalled();

		loadPreview(800, 600);
		await Promise.resolve();
		await fireEvent.click(screen.getByRole('button', { name: 'Apply crop' }));

		await waitFor(() => expect(onDrop).toHaveBeenCalledWith([cropped]));
		expect(mocks.cropImageFile).toHaveBeenCalledWith(photo, {
			x: 100,
			y: 0,
			width: 600,
			height: 600
		});
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('passes a dropped SVG straight through without opening the cropper', async () => {
		const onDrop = vi.fn();
		const { container } = render(KleriDragNDrop, {
			props: {
				allowedTypes: ['image'],
				multiple: false,
				crop: true,
				onDrop
			}
		});
		const zone = within(container).getByLabelText('Upload files');
		const svg = new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' });

		await fireEvent.drop(zone, { dataTransfer: makeDataTransfer([svg]) });

		await waitFor(() => expect(onDrop).toHaveBeenCalledWith([svg]));
		expect(mocks.cropImageFile).not.toHaveBeenCalled();
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});
});
