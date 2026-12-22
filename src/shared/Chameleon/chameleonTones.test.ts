import { chameleonTones } from './chameleonTones';

describe('chameleonTones', () => {
    it('works out the design\'s shades of the lime', () => {
        expect(chameleonTones('#B5E550')).toMatchObject({ main: '#B5E550', shade: '#87cb3e', dark: '#539537', deep: '#305e24', eye: '#e8f0cb', ink: '#152513' });
    });

    it('gives every accent its own shades, darker from shade to deep', () => {
        const lightness = (hex: string): number => [1, 3, 5].reduce((sum, start) => sum + parseInt(hex.slice(start, start + 2), 16), 0);
        for (const skin of ['#3DD9C5', '#FF8A6B', '#B69CFF', '#808080']) {
            const tones = chameleonTones(skin);
            expect(lightness(tones.shade)).toBeLessThan(lightness(tones.main));
            expect(lightness(tones.dark)).toBeLessThan(lightness(tones.shade));
            expect(lightness(tones.deep)).toBeLessThan(lightness(tones.dark));
        }
    });

    it('keeps a colour that is not #RRGGBB, and takes the mark\'s colour as given', () => {
        expect(chameleonTones('lime').shade).toBe('lime');
        expect(chameleonTones('#B5E550', '#CFC9BC').mark).toBe('#CFC9BC');
    });
});
