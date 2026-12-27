import { applyAccent } from '@theme/accent';
import { darkTheme, lightTheme } from '@theme/colors';
import { figureColors } from './figureColors';

const [GREEN, ORANGE, BLUE] = [null, 35, 220];
const PINK = '#F58CC8';
const dark = (hue: number | null) => figureColors(applyAccent(darkTheme, hue, true), true);

describe('figureColors', () => {
    it('says "too little" in orange and "too much" in blue', () => {
        expect(dark(GREEN)).toMatchObject({ low: { fill: '#F2B455' }, high: { fill: '#89AFFC' }, muscle: { best: darkTheme.primary, high: '#89AFFC' } });
        expect(figureColors(lightTheme, false).high.fill).toBe('#5F86D6');
    });

    it('takes pink for the one the accent is too close to, and only for that', () => {
        expect(dark(ORANGE).low.fill).toBe(PINK);
        expect(dark(ORANGE).high.fill).toBe('#89AFFC');
        expect(dark(BLUE).high.fill).toBe(PINK);
        expect(dark(BLUE).low.fill).toBe('#F2B455');
    });
});
