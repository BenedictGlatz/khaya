import { parseDisplayDate, parseWeight } from './weightEntry';

describe('parseWeight', () => {
    it('reads a dot or a comma as the decimal mark', () => {
        expect(parseWeight('75.5')).toBe(75.5);
        expect(parseWeight(' 75,5 ')).toBe(75.5);
    });

    it('refuses what cannot be a body weight', () => {
        expect(parseWeight('')).toBeNull();
        expect(parseWeight('abc')).toBeNull();
        expect(parseWeight('0')).toBeNull();
        expect(parseWeight('-70')).toBeNull();
        expect(parseWeight('7500')).toBeNull();
    });
});

describe('parseDisplayDate', () => {
    const today = new Date(2026, 11, 13);

    it('turns DD.MM.YYYY into an ISO date', () => {
        expect(parseDisplayDate('5.3.2026', today)).toBe('2026-03-05');
        expect(parseDisplayDate('13.12.2026', today)).toBe('2026-12-13');
    });

    it('refuses malformed and impossible dates', () => {
        expect(parseDisplayDate('2026-03-05', today)).toBeNull();
        expect(parseDisplayDate('31.02.2026', today)).toBeNull();
        expect(parseDisplayDate('10.13.2026', today)).toBeNull();
        expect(parseDisplayDate('00.01.2026', today)).toBeNull();
    });

    it('refuses a day in the future', () => {
        expect(parseDisplayDate('14.12.2026', today)).toBeNull();
    });
});
