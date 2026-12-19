import { cardSurface, navBarSurface, smallSurface, CARD_EDGE_WIDTH, NAV_BAR_HEIGHT, SMALL_EDGE_WIDTH } from './surfaces';
import { darkTheme, lightTheme } from './colors';

describe('cardSurface', () => {
    it('gives a card a thick neutral rim in dark mode, and no shadow', () => {
        const style = cardSurface(darkTheme, true);
        expect(style).toMatchObject({ backgroundColor: darkTheme.surface, borderWidth: CARD_EDGE_WIDTH, borderColor: darkTheme.edge });
        expect(style.shadowOpacity).toBeUndefined();
    });

    it('gives a card a soft shadow and no rim in light mode', () => {
        const style = cardSurface(lightTheme, false);
        expect(style.backgroundColor).toBe(lightTheme.surface);
        expect(style.borderWidth).toBeUndefined();
        expect(style.shadowOpacity).toBeGreaterThan(0);
    });
});

describe('smallSurface', () => {
    it('gives a small element a thin rim in both themes', () => {
        expect(smallSurface(darkTheme)).toMatchObject({ borderWidth: SMALL_EDGE_WIDTH, borderColor: darkTheme.edge });
        expect(smallSurface(lightTheme)).toMatchObject({ borderWidth: SMALL_EDGE_WIDTH, borderColor: lightTheme.edge });
    });
});

describe('navBarSurface', () => {
    it('is a rimless pill casting its shadow upwards, in both themes', () => {
        for (const [colors, isDarkMode] of [[darkTheme, true], [lightTheme, false]] as const) {
            const style = navBarSurface(colors, isDarkMode);
            expect(style).toMatchObject({ backgroundColor: colors.navBar, height: NAV_BAR_HEIGHT, borderRadius: NAV_BAR_HEIGHT / 2 });
            expect(style.borderWidth).toBeUndefined();
            expect(style.shadowOffset?.height).toBeLessThan(0);
        }
    });
});
