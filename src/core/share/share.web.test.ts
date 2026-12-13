/**
 * @jest-environment jsdom
 */
import { copyText, shareText } from './share.web';

// jsdom has neither navigator.share nor navigator.clipboard; each test sets what it needs.
const setNavigator = (key: 'share' | 'clipboard', value: unknown): void => {
    Object.defineProperty(navigator, key, { value, configurable: true, writable: true });
};

describe('shareText (web)', () => {
    afterEach(() => {
        setNavigator('share', undefined);
        setNavigator('clipboard', undefined);
    });

    it('uses the Web Share API where there is one', async () => {
        const share = jest.fn().mockResolvedValue(undefined);
        setNavigator('share', share);
        expect(await shareText('Rice')).toBe('shared');
        expect(share).toHaveBeenCalledWith({ text: 'Rice' });
    });

    it('treats closing the share sheet as cancelled', async () => {
        const abort = new Error('closed');
        abort.name = 'AbortError';
        setNavigator('share', jest.fn().mockRejectedValue(abort));
        expect(await shareText('Rice')).toBe('cancelled');
    });

    it('copies to the clipboard without a share sheet', async () => {
        const writeText = jest.fn().mockResolvedValue(undefined);
        setNavigator('clipboard', { writeText });
        expect(await shareText('Rice')).toBe('copied');
        expect(writeText).toHaveBeenCalledWith('Rice');
    });

    it('fails when neither is there', async () => {
        expect(await shareText('Rice')).toBe('failed');
    });

    it('copies with copyText, and says when it cannot', async () => {
        expect(await copyText('key')).toBe(false);
        const writeText = jest.fn().mockResolvedValue(undefined);
        setNavigator('clipboard', { writeText });
        expect(await copyText('key')).toBe(true);
        expect(writeText).toHaveBeenCalledWith('key');
    });
});
