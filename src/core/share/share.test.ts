import { Share } from 'react-native';
import { shareText } from './share';

describe('shareText (native)', () => {
    afterEach(() => jest.restoreAllMocks());

    it('hands the text to the share sheet', async () => {
        const spy = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
        expect(await shareText('Rice')).toBe('shared');
        expect(spy).toHaveBeenCalledWith({ message: 'Rice' });
    });

    it('reports a dismissed sheet as cancelled', async () => {
        jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction });
        expect(await shareText('Rice')).toBe('cancelled');
    });

    it('reports an error as failed', async () => {
        jest.spyOn(Share, 'share').mockRejectedValue(new Error('no sheet'));
        expect(await shareText('Rice')).toBe('failed');
    });
});
