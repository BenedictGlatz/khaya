import { tapFeedback } from '@core/haptics';

/**
 * A press handler that can be felt, on the web. The iPhone ticks only after the press has been handled,
 * when Safari toggles the switch of the button's `HapticTap`. So the handler runs right after that: it
 * may take the button off the page, as a ticked item leaves its list or a dialog closes.
 * @param handler - What the press does, if anything
 * @returns The handler with the tick before it, or nothing without a handler
 */
export const withTapFeedback = (handler: (() => void) | undefined): (() => void) | undefined => handler && (() => {
    tapFeedback();
    setTimeout(handler, 0);
});
