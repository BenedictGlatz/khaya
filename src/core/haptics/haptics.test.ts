import * as Haptics from 'expo-haptics';
import { tapFeedback } from './haptics';

describe('tapFeedback (native)', () => {
    it('plays the light selection tap', () => {
        tapFeedback();
        expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    });

    it('does not throw when the device cannot vibrate', async () => {
        jest.mocked(Haptics.selectionAsync).mockRejectedValueOnce(new Error('no motor'));
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        expect(() => tapFeedback()).not.toThrow();
        // Let the rejected promise settle inside tapFeedback.
        await Promise.resolve();
    });
});
