import { normalizeUsualSauna, readSaunaSession, sameSauna, saunaExtraGlasses } from './sauna';

describe('saunaExtraGlasses', () => {
    it('grows with the time: half a litre for 20 minutes at 90 °C', () => {
        expect(saunaExtraGlasses({ minutes: 10, temperature: 90 })).toBe(1);
        expect(saunaExtraGlasses({ minutes: 20, temperature: 90 })).toBe(2);
        expect(saunaExtraGlasses({ minutes: 40, temperature: 90 })).toBe(4);
    });

    it('grows with the heat', () => {
        expect(saunaExtraGlasses({ minutes: 40, temperature: 60 })).toBe(2);
        expect(saunaExtraGlasses({ minutes: 40, temperature: 110 })).toBe(6);
    });

    it('is nothing without a session, a glass at least with one, and 2 l at most', () => {
        expect(saunaExtraGlasses(null)).toBe(0);
        expect(saunaExtraGlasses({ minutes: 5, temperature: 60 })).toBe(1);
        expect(saunaExtraGlasses({ minutes: 90, temperature: 110 })).toBe(8);
    });
});

describe('stored sessions', () => {
    it('are kept within the limits, and nonsense is none', () => {
        expect(readSaunaSession({ minutes: 500, temperature: 20 })).toEqual({ minutes: 90, temperature: 60 });
        expect(readSaunaSession({ minutes: '20', temperature: 90 })).toBeNull();
        expect(readSaunaSession(null)).toBeNull();
        expect(normalizeUsualSauna(null)).toEqual({ minutes: 20, temperature: 90 });
    });

    it('can be compared', () => {
        expect(sameSauna({ minutes: 20, temperature: 90 }, { minutes: 20, temperature: 90 })).toBe(true);
        expect(sameSauna({ minutes: 20, temperature: 90 }, { minutes: 25, temperature: 90 })).toBe(false);
    });
});
