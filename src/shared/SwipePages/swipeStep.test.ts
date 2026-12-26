import { swipeStep } from './swipeStep';

describe('swipeStep', () => {
    it('turns to the next page on a swipe to the left, the previous on one to the right', () => {
        expect(swipeStep(-60, 0)).toBe(1);
        expect(swipeStep(60, 0)).toBe(-1);
    });

    it('takes a short flick, but not a short slow push', () => {
        expect(swipeStep(-20, -0.5)).toBe(1);
        expect(swipeStep(20, 0.1)).toBe(0);
        expect(swipeStep(0, 0)).toBe(0);
    });

    it('ignores a flick against the direction travelled', () => {
        expect(swipeStep(-20, 0.5)).toBe(0);
    });
});
