import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import KleriDragNDrop from './KleriDragNDrop.svelte';

beforeAll(() => {
	// happy-dom does not implement the Web Animations API that Svelte's
	// transition directives rely on.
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
	// happy-dom's Animation#cancel() rejects the eagerly-created `finished`
	// promise, which surfaces as an unhandled rejection when Svelte tears down
	// a transition.
	const cancelAnimation = Animation.prototype.cancel;
	Animation.prototype.cancel = function cancelWithHandledFinished(this: Animation) {
		void this.finished.catch(() => {});
		cancelAnimation.call(this);
	};
});

const mocks = vi.hoisted(() => ({
	invoke: vi.fn(),
	convertFileSrc: vi.fn((path: string) => `asset://localhost/${encodeURIComponent(path)}`),
	open: vi.fn(),
	onDragDropEvent: vi.fn(async () => () => {})
}));

vi.mock('@tauri-apps/api/core', () => ({
	invoke: mocks.invoke,
	convertFileSrc: mocks.convertFileSrc
}));
vi.mock('@tauri-apps/api/webview', () => ({
	getCurrentWebview: () => ({ onDragDropEvent: mocks.onDragDropEvent })
}));
vi.mock('@tauri-apps/plugin-dialog', () => ({ open: mocks.open }));

function loadPreview(width: number, height: number) {
	const image = document.querySelector('img[alt="Selected image to crop"]') as HTMLImageElement;
	Object.defineProperty(image, 'naturalWidth', { configurable: true, value: width });
	Object.defineProperty(image, 'naturalHeight', { configurable: true, value: height });
	image.dispatchEvent(new Event('load'));
}

async function clickDropzone(path = '/tmp/photo.jpg') {
	mocks.open.mockResolvedValue(path);
	await fireEvent.click(screen.getByLabelText('Logo'));
}

async function pickPhoto(path = '/tmp/photo.jpg') {
	await clickDropzone(path);
	return screen.findByRole('dialog');
}

describe('KleriDragNDrop (Tauri) image crop', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.onDragDropEvent.mockResolvedValue(() => {});
	});

	afterEach(() => cleanup());

	it('previews a picked photo, crops it and drops the cropped path', async () => {
		const onDrop = vi.fn();
		mocks.invoke.mockImplementation(async (command: string) => {
			if (command === 'read_image_preview') return 'data:image/png;base64,AAAA';
			if (command === 'crop_image') return '/appdata/tmp/crops/crop_1.jpg';
			throw new Error(`unexpected command ${command}`);
		});
		render(KleriDragNDrop, {
			props: {
				label: 'Logo',
				allowedTypes: ['image'],
				multiple: false,
				crop: { aspectRatio: 1, title: 'Crop logo' },
				onDrop
			}
		});

		await pickPhoto();
		expect(screen.getByText('Crop logo')).toBeInTheDocument();
		expect(mocks.invoke).toHaveBeenCalledWith('read_image_preview', {
			sourcePath: '/tmp/photo.jpg'
		});

		loadPreview(800, 600);
		await Promise.resolve();
		await fireEvent.click(screen.getByRole('button', { name: 'Apply crop' }));

		await waitFor(() => expect(onDrop).toHaveBeenCalledWith(['/appdata/tmp/crops/crop_1.jpg']));
		expect(mocks.invoke).toHaveBeenCalledWith('crop_image', {
			sourcePath: '/tmp/photo.jpg',
			x: 100,
			y: 0,
			width: 600,
			height: 600
		});
	});

	it('leaves the selection unchanged when the crop dialog is cancelled', async () => {
		const onDrop = vi.fn();
		mocks.invoke.mockResolvedValue('data:image/png;base64,AAAA');
		render(KleriDragNDrop, {
			props: {
				label: 'Logo',
				allowedTypes: ['image'],
				multiple: false,
				crop: true,
				files: ['/appdata/avatars/avatar_old.png'],
				onDrop
			}
		});

		await pickPhoto();
		await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

		expect(onDrop).not.toHaveBeenCalled();
		expect(mocks.invoke).toHaveBeenCalledTimes(1);
	});

	it('passes SVG through without opening the cropper', async () => {
		const onDrop = vi.fn();
		render(KleriDragNDrop, {
			props: {
				label: 'Logo',
				allowedTypes: ['image'],
				multiple: false,
				crop: true,
				onDrop
			}
		});

		await clickDropzone('/tmp/logo.svg');

		await waitFor(() => expect(onDrop).toHaveBeenCalledWith(['/tmp/logo.svg']));
		expect(mocks.invoke).not.toHaveBeenCalled();
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('keeps the dialog open with the backend error when cropping fails', async () => {
		const onDrop = vi.fn();
		mocks.invoke.mockImplementation(async (command: string) => {
			if (command === 'read_image_preview') return 'data:image/png;base64,AAAA';
			throw { Validation: 'The crop area is outside the image' };
		});
		render(KleriDragNDrop, {
			props: {
				label: 'Logo',
				allowedTypes: ['image'],
				multiple: false,
				crop: true,
				onDrop
			}
		});

		await pickPhoto();
		loadPreview(800, 600);
		await Promise.resolve();
		await fireEvent.click(screen.getByRole('button', { name: 'Apply crop' }));

		expect(await screen.findByRole('alert')).toHaveTextContent(
			'The crop area is outside the image'
		);
		expect(onDrop).not.toHaveBeenCalled();
	});

	it('shows a dropzone error when the preview cannot be read', async () => {
		mocks.invoke.mockRejectedValue({ Validation: 'That file is not an image' });
		render(KleriDragNDrop, {
			props: {
				label: 'Logo',
				allowedTypes: ['image'],
				multiple: false,
				crop: true
			}
		});

		await clickDropzone();

		expect(await screen.findByText('That file is not an image')).toBeInTheDocument();
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});
});
