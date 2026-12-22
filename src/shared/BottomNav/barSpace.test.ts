import { heightOfBarArea, spaceBelowBar } from './barSpace';

describe('barSpace', () => {
    it('keeps clear of the home indicator, and of the edge without one', () => {
        expect(spaceBelowBar(34)).toBe(56);
        expect(spaceBelowBar(0)).toBe(14);
    });

    it('holds the bar and the gap above it', () => {
        expect(heightOfBarArea(34)).toBe(8 + 70 + 56);
    });
});
