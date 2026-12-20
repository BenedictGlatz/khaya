import { formatEuro } from './money';

describe('formatEuro', () => {
    it('writes a price as German does', () => {
        expect(formatEuro(1.79, 'de')).toBe('1,79 €');
        expect(formatEuro(12, 'de-DE')).toBe('12,00 €');
    });

    it('writes a price as English does', () => {
        expect(formatEuro(1.79, 'en')).toBe('€1.79');
    });

    it('rounds to cents and shows nothing odd for a missing price', () => {
        expect(formatEuro(0.125, 'en')).toBe('€0.13');
        expect(formatEuro(Number.NaN, 'de')).toBe('0,00 €');
    });
});
