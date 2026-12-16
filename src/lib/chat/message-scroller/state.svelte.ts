import { createContext } from 'svelte';

/** How far from the end (px) still counts as "at the end". */
const END_THRESHOLD = 48;

/**
 * Scroll state of one conversation. It follows new content while the reader
 * is at the end of the thread, lets go as soon as they scroll back, and picks
 * up again when they return to the end or send a message.
 */
export class MessageScrollerState {
	viewport = $state<HTMLElement | null>(null);
	/** True when the viewport is scrolled to (or within a few px of) the end. */
	atEnd = $state(true);
	/** True while new content keeps the viewport pinned to the end. */
	following = $state(true);
	/** False until the first frame has painted; anchors that mount before it don't scroll. */
	ready = $state(false);

	#autoScroll: () => boolean;
	/** Ignore scroll events caused by our own scrolling until this frame count passes. */
	#programmatic = 0;
	#smoothTimer: ReturnType<typeof setTimeout> | undefined;

	constructor(autoScroll: () => boolean) {
		this.#autoScroll = autoScroll;
	}

	#distanceToEnd(el: HTMLElement): number {
		return el.scrollHeight - el.clientHeight - el.scrollTop;
	}

	/** Scrolls to the newest content and re-engages following. */
	scrollToEnd(behavior: ScrollBehavior = 'instant') {
		const el = this.viewport;
		if (!el) return;
		this.following = true;
		const smooth =
			behavior === 'smooth' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		this.#programmatic++;
		el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'instant' });
		const release = () => {
			this.#programmatic = Math.max(0, this.#programmatic - 1);
			this.#update(el);
		};
		if (smooth) {
			clearTimeout(this.#smoothTimer);
			this.#smoothTimer = setTimeout(release, 700);
		} else {
			requestAnimationFrame(() => requestAnimationFrame(release));
		}
	}

	scrollToStart(behavior: ScrollBehavior = 'instant') {
		this.following = false;
		this.viewport?.scrollTo({ top: 0, behavior });
	}

	/** Scrolls a message (by its `messageId`) into view. Returns false when it isn't rendered. */
	scrollToMessage(id: string, behavior: ScrollBehavior = 'smooth'): boolean {
		const target = this.viewport?.querySelector<HTMLElement>(
			`[data-message-id="${CSS.escape(id)}"]`
		);
		if (!target) return false;
		this.following = false;
		target.scrollIntoView({ block: 'start', behavior });
		return true;
	}

	#update(el: HTMLElement) {
		this.atEnd = this.#distanceToEnd(el) <= END_THRESHOLD;
		if (this.atEnd) this.following = true;
		else if (this.#programmatic === 0) this.following = false;
	}

	handleScroll = () => {
		if (this.viewport) this.#update(this.viewport);
	};

	/** Content grew or the viewport resized. */
	handleResize = () => {
		const el = this.viewport;
		if (!el) return;
		if (this.#autoScroll() && this.following) {
			this.#programmatic++;
			el.scrollTop = el.scrollHeight;
			requestAnimationFrame(() => {
				this.#programmatic = Math.max(0, this.#programmatic - 1);
				this.#update(el);
			});
		} else {
			this.atEnd = this.#distanceToEnd(el) <= END_THRESHOLD;
		}
	};

	/** A new anchor message (usually the user's) mounted: bring it and its reply into view. */
	anchor() {
		if (this.ready) this.scrollToEnd('smooth');
	}

	destroy() {
		clearTimeout(this.#smoothTimer);
	}
}

export const [getMessageScroller, setMessageScroller] = createContext<MessageScrollerState>();
