import { isMissed } from './assumedCards';

describe('isMissed', () => {
    it('is only true for the card whose tick was taken away', () => {
        expect(isMissed({ waterMissed: true }, 'water')).toBe(true);
        expect(isMissed({ waterMissed: true }, 'steps')).toBe(false);
        expect(isMissed({ stepsMissed: 'yes' }, 'steps')).toBe(false);
        expect(isMissed(undefined, 'water')).toBe(false);
    });
});
