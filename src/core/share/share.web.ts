/**
 * Sharing plain text in the browser. Native is share.ts.
 *
 * Safari on the iPhone and Chrome on Android have the Web Share API, which opens
 * the system share sheet. Desktop browsers without it get the text copied to the
 * clipboard instead.
 */
import type { ShareOutcome } from './share';

/**
 * Opens the browser's share sheet with a text, or copies the text where there is none.
 * Must be called straight from a tap, since browsers allow both only then.
 * @param text - The text to share
 * @returns What became of it
 */
export const shareText = async (text: string): Promise<ShareOutcome> => {
    if (typeof navigator === 'undefined') {
        return 'failed';
    }

    if (typeof navigator.share === 'function') {
        try {
            await navigator.share({ text });
            return 'shared';
        } catch (error) {
            // Closing the sheet rejects with an AbortError; that is not a failure.
            if (error instanceof Error && error.name === 'AbortError') {
                return 'cancelled';
            }
            // Any other refusal: fall through to the clipboard.
        }
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
            await navigator.clipboard.writeText(text);
            return 'copied';
        } catch {
            return 'failed';
        }
    }
    return 'failed';
};

/**
 * Copies a text to the clipboard. Must be called straight from a tap.
 * @param text - The text to copy
 * @returns Whether the clipboard took it
 */
export const copyText = async (text: string): Promise<boolean> => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return false;
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
};
