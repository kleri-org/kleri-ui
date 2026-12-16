import { createContext } from 'svelte';

export type TraceStatus = 'running' | 'done' | 'error';

export interface TraceLineContext {
	readonly status: TraceStatus;
}

export const [getTraceLine, setTraceLine] = createContext<TraceLineContext>();

/** Optional lookup: `Trace.Icon` and `Trace.Title` also work outside a line. */
export function getTraceLineOptional(): TraceLineContext | undefined {
	try {
		return getTraceLine();
	} catch {
		return undefined;
	}
}
