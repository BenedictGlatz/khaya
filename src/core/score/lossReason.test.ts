import { lossReasonOf } from './lossReason';

describe('lossReasonOf', () => {
    it('names what took the points of a day', () => {
        const drinks = { alcoholDrinks: [{ id: 'a', drink: 'beerSmall' }] };
        expect(lossReasonOf(drinks, '2027-01-01', '2027-01-02')).toBe('alcohol');
        expect(lossReasonOf({ ...drinks, smokeFree: false }, '2027-01-01', '2027-01-02')).toBe('smoking');
    });

    it('names too little water, which can still be made good', () => {
        expect(lossReasonOf({ waterGlasses: 2, scoreParts: { water: 0.3 } }, '2027-01-04', '2027-01-04')).toBe('water');
    });

    it('tells a day without an entry apart from one that can still get its first', () => {
        expect(lossReasonOf(undefined, '2027-01-02', '2027-01-02')).toBe('notYet');
        expect(lossReasonOf(undefined, '2026-12-30', '2027-01-02')).toBe('noEntry');
    });
});
