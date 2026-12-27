import { AA_CONTRAST, MAX_ACCENT_HUE, accentName, applyAccent, clampHue, contrastRatio, deriveAccent, hslToHex, hueBetween, hueOf, relativeLuminance } from './accent';
import { darkTheme, lightTheme } from './colors';

describe('hslToHex', () => {
    it('converts the primary colours and grey', () => {
        expect(hslToHex(0, 100, 50)).toBe('#ff0000');
        expect(hslToHex(120, 100, 50)).toBe('#00ff00');
        expect(hslToHex(240, 100, 50)).toBe('#0000ff');
        expect(hslToHex(0, 0, 50)).toBe('#808080');
    });
});

describe('contrastRatio', () => {
    it('is 21 between black and white and 1 for equal colours', () => {
        expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
        expect(contrastRatio('#123456', '#123456')).toBe(1);
    });
});

describe('deriveAccent', () => {
    it('keeps text on the card and on the fill readable for every hue, in both modes', () => {
        for (let hue = 0; hue <= MAX_ACCENT_HUE; hue += 15) {
            for (const isDarkMode of [true, false]) {
                const accent = deriveAccent(hue, isDarkMode);
                const card = isDarkMode ? darkTheme.surface : lightTheme.surface;
                expect(contrastRatio(accent.primaryText, card)).toBeGreaterThanOrEqual(AA_CONTRAST);
                expect(contrastRatio(accent.onPrimary, accent.primary)).toBeGreaterThanOrEqual(AA_CONTRAST);
            }
        }
    });

    it('is pastel in light mode, whichever hue', () => {
        for (let hue = 0; hue <= MAX_ACCENT_HUE; hue += 15) {
            expect(relativeLuminance(deriveAccent(hue, false).primary)).toBeGreaterThanOrEqual(0.52);
        }
    });

    it('gives a faint wash of the fill', () => {
        expect(deriveAccent(200, true).primarySoft).toMatch(/^rgba\(\d+, \d+, \d+, 0\.16\)$/);
    });
});

describe('applyAccent', () => {
    it('leaves the palette alone without a choice', () => {
        expect(applyAccent(darkTheme, null, true)).toBe(darkTheme);
    });

    it('replaces only the accent roles with a choice', () => {
        const themed = applyAccent(lightTheme, 200, false);
        expect(themed.primary).toBe(deriveAccent(200, false).primary);
        expect(themed.background).toBe(lightTheme.background);
    });
});

describe('accentName and clampHue', () => {
    it('names hues as the design does', () => {
        expect(accentName(0)).toBe('coral');
        expect(accentName(82)).toBe('lime');
        expect(accentName(230)).toBe('blue');
        expect(accentName(350)).toBe('coral');
    });

    it('keeps a hue on the band', () => {
        expect(clampHue(-4)).toBe(0);
        expect(clampHue(400)).toBe(MAX_ACCENT_HUE);
        expect(clampHue(81.6)).toBe(82);
    });
});

describe('the palettes', () => {
    it('keep coloured text readable on cards and small elements, in both modes', () => {
        for (const theme of [darkTheme, lightTheme]) {
            const texts = [theme.primaryText, theme.warningText, theme.errorText, theme.proteinText, theme.carbsText, theme.fatText, theme.textMuted];
            for (const text of texts) {
                expect(contrastRatio(text, theme.surface)).toBeGreaterThanOrEqual(AA_CONTRAST);
                expect(contrastRatio(text, theme.surfaceLight)).toBeGreaterThanOrEqual(AA_CONTRAST);
            }
            expect(contrastRatio(theme.onPrimary, theme.primary)).toBeGreaterThanOrEqual(AA_CONTRAST);
            expect(contrastRatio(theme.onError, theme.error)).toBeGreaterThanOrEqual(AA_CONTRAST);
        }
    });
});

describe('hueBetween (#435)', () => {
    it('goes the shorter way round the colour wheel', () => {
        expect(hueBetween(82, 200, 0)).toBe(82);
        expect(hueBetween(82, 200, 0.5)).toBe(141);
        expect(hueBetween(82, 200, 1)).toBe(200);
        // From lime to pink through yellow and red.
        expect(hueBetween(82, 330, 0.5)).toBe(26);
        expect(hueBetween(82, 330, 1)).toBe(330);
    });
});

describe('hueOf', () => {
    it('gives the hue a colour was made from', () => {
        for (const hue of [0, 35, 82, 150, 220, 300]) expect(Math.round(hueOf(hslToHex(hue, 70, 50)))).toBe(hue);
        expect(hueOf('#808080')).toBe(0);
    });
});
