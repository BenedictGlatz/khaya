/**
 * Sharing plain text on iOS and Android, through the system share sheet.
 * The browser version is share.web.ts.
 */
import { Share } from 'react-native';

/**
 * What became of a share: handed to the share sheet, copied to the clipboard
 * (browsers without a share sheet), dismissed by the user, or not possible.
 */
export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

/**
 * Opens the share sheet with a text, to send it by message, mail, a notes app, …
 * @param text - The text to share
 * @returns What became of it
 */
export const shareText = async (text: string): Promise<ShareOutcome> => {
    try {
        const result = await Share.share({ message: text });
        return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
    } catch {
        return 'failed';
    }
};

/**
 * Copies a text. iOS and Android have no clipboard API without an extra native
 * module, so this opens the share sheet, whose "Copy" does the same.
 * @param text - The text to copy
 * @returns Whether the share sheet took it
 */
export const copyText = async (text: string): Promise<boolean> => (await shareText(text)) === 'shared';
