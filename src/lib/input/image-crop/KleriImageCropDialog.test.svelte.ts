import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import KleriImageCropDialog from './KleriImageCropDialog.svelte';

function loadImage(width: number, height: number) {
	const image = document.querySelector('img') as HTMLImageElement;
	Object.defineProperty(image, 'naturalWidth', { configurable: true, value: width });
	Object.defineProperty(image, 'naturalHeight', { configurable: true, value: height });
	image.dispatchEvent(new Event('load'));
}

describe('KleriImageCropDialog', () => {
	afterEach(() => cleanup());

	it('renders the dialog, loads the image and confirms the whole free crop', async () => {
		const onConfirm = vi.fn();
		render(KleriImageCropDialog, {
			props: {
				open: true,
				src: 'blob:photo',
				title: 'Crop logo',
				onConfirm
			}
		});

		expect(screen.getByRole('dialog')).toBeInTheDocument();
		expect(screen.getByText('Crop logo')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Apply crop' })).toBeDisabled();

		loadImage(800, 600);
		await Promise.resolve();

		const apply = screen.getByRole('button', { name: 'Apply crop' });
		expect(apply).toBeEnabled();
		await fireEvent.click(apply);

		expect(onConfirm).toHaveBeenCalledWith({ x: 0, y: 0, width: 800, height: 600 });
	});

	it('starts a fixed-ratio crop at the largest centred rectangle', async () => {
		const onConfirm = vi.fn();
		render(KleriImageCropDialog, {
			props: {
				open: true,
				src: 'blob:portrait',
				aspectRatio: 1,
				onConfirm
			}
		});

		loadImage(800, 600);
		await Promise.resolve();
		await fireEvent.click(screen.getByRole('button', { name: 'Apply crop' }));

		expect(onConfirm).toHaveBeenCalledWith({ x: 100, y: 0, width: 600, height: 600 });
	});

	it('shows an error when the preview cannot load and keeps apply disabled', async () => {
		render(KleriImageCropDialog, {
			props: { open: true, src: 'blob:broken', onConfirm: vi.fn() }
		});

		document.querySelector('img')!.dispatchEvent(new Event('error'));
		await Promise.resolve();

		expect(screen.getByRole('alert')).toHaveTextContent('That image could not be previewed.');
		expect(screen.getByRole('button', { name: 'Apply crop' })).toBeDisabled();
	});

	it('calls onCancel when cancelled', async () => {
		const onCancel = vi.fn();
		render(KleriImageCropDialog, {
			props: { open: true, src: 'blob:photo', onConfirm: vi.fn(), onCancel }
		});

		await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	it('keeps the dialog open and shows an error when the crop is rejected', async () => {
		const onConfirm = vi.fn(async () => {
			throw new Error('The crop area is outside the image');
		});
		render(KleriImageCropDialog, {
			props: { open: true, src: 'blob:photo', onConfirm }
		});

		loadImage(400, 300);
		await Promise.resolve();
		await fireEvent.click(screen.getByRole('button', { name: 'Apply crop' }));

		expect(await screen.findByRole('alert')).toHaveTextContent(
			'The crop area is outside the image'
		);
	});
});
