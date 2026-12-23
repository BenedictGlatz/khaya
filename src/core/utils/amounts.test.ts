import { formatGrams, parseAmount } from './amounts';

describe('formatGrams and parseAmount', () => {
    it('shows whole grams, and one decimal for small amounts', () => {
        expect(formatGrams(266.67, 'de')).toBe('267');
        expect(formatGrams(2.5, 'de')).toBe('2,5');
    });

    it('reads a comma or a point, and refuses what is not an amount', () => {
        expect(parseAmount('80')).toBe(80);
        expect(parseAmount('2,5')).toBe(2.5);
        expect(parseAmount('')).toBeNull();
        expect(parseAmount('-3')).toBeNull();
        expect(parseAmount('abc')).toBeNull();
    });
});
