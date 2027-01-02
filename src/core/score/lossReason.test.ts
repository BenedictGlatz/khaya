import { lossReasonOf } from './lossReason';

describe('lossReasonOf', () => {
    it('names what took the points of a day', () => {
        const drinks = { alcoholDrinks: [{ id: 'a', drink: 'beerSmall' }] };
        expect(lossReasonOf(drinks)).toBe('alcohol');
        expect(lossReasonOf({ ...drinks, smokeFree: false })).toBe('smoking');
    });

    it('names too little water, which can still be made good', () => {
        expect(lossReasonOf({ waterGlasses: 2, scoreParts: { water: 0.3 } })).toBe('water');
    });

    it('does not guess when the day names no reason', () => {
        expect(lossReasonOf(undefined)).toBeUndefined();
    });
});
