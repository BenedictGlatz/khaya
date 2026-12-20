import { formatSigned } from './signedNumber';

describe('formatSigned', () => {
    it('shows the sign, the decimals and the language\'s decimal mark', () => {
        expect(formatSigned(0.25, 'en')).toBe('+0.25');
        expect(formatSigned(-0.4, 'de')).toBe('−0,40');
        expect(formatSigned(-150, 'en', 0)).toBe('−150');
    });

    it('shows no sign for what rounds to zero', () => {
        expect(formatSigned(0, 'en')).toBe('0.00');
        expect(formatSigned(-0.001, 'en')).toBe('0.00');
    });
});
