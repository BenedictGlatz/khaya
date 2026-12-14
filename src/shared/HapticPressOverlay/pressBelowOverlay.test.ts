import { Platform } from 'react-native';
import { pressBelowOverlay } from './pressBelowOverlay';

describe('pressBelowOverlay', () => {
    const originalOS = Platform.OS;
    afterEach(() => {
        Platform.OS = originalOS;
    });

    it('keeps the row\'s handler on native, where the row handles presses itself', () => {
        Platform.OS = 'ios';
        const handler = jest.fn();
        expect(pressBelowOverlay(handler)).toBe(handler);
    });

    it('drops it on the web, where the overlay handles presses', () => {
        Platform.OS = 'web';
        expect(pressBelowOverlay(jest.fn())).toBeUndefined();
    });
});
