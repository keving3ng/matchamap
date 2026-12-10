/**
 * The only module allowed to call setTimeout directly (lint rule matcha/no-bare-timers).
 * Prefer an effect dependency or an event over waiting; use these helpers when a delay is
 * the actual requirement (debounce, delayed dismiss) so it can always be cancelled.
 */

export type CancelTimer = () => void;

/** Run `callback` once after `delayMs`. Call the returned function to cancel it. */
export function runAfter(callback: () => void, delayMs: number): CancelTimer {
	const timerId = setTimeout(callback, delayMs);
	return () => clearTimeout(timerId);
}

export interface Debounced<Args extends unknown[]> {
	(...args: Args): void;
	cancel: CancelTimer;
}

/** Call `callback` only after `delayMs` has passed without another call. */
export function debounce<Args extends unknown[]>(
	callback: (...args: Args) => void,
	delayMs: number,
): Debounced<Args> {
	let cancelPending: CancelTimer = () => undefined;
	const debounced = (...args: Args): void => {
		cancelPending();
		cancelPending = runAfter(() => callback(...args), delayMs);
	};
	debounced.cancel = () => cancelPending();
	return debounced;
}
