import { chameleonTones } from '@shared/Chameleon';
import { waterColors } from './waterColors';

describe('waterColors', () => {
    it('takes the water from the tones of the chameleon', () => {
        const tones = chameleonTones('#B5E550');
        expect(waterColors('#B5E550', '#1F1D1A')).toMatchObject({ water: tones.main, back: tones.shade });
    });

    it('lets the empty drop follow the card: dark on a dark one, pale on a white one', () => {
        const red = (hex: string): number => parseInt(hex.slice(1, 3), 16);
        expect(red(waterColors('#B5E550', '#1F1D1A').empty)).toBeLessThan(red('#B5E550'));
        expect(red(waterColors('#B5E550', '#FFFFFF').empty)).toBeGreaterThan(red('#B5E550'));
    });
});
