import { tapFeedback } from '@core/haptics';

/**
 * A press handler that can be felt: a short tick, then the handler itself. The tick comes from
 * expo-haptics or Android's browser; for the iPhone's browser the button also holds a `HapticTap`.
 * @param handler - What the press does, if anything
 * @returns The handler with the tick before it, or nothing without a handler
 */
export const withTapFeedback = (handler: (() => void) | undefined): (() => void) | undefined => handler && (() => {
    tapFeedback();
    handler();
});
