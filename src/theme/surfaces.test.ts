import { cardSurface, smallSurface, CARD_EDGE_WIDTH, SMALL_EDGE_WIDTH } from './surfaces';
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
