import { weekSwipeStep } from './weekSwipe';

describe('weekSwipeStep', () => {
    it('turns to the next week on a swipe to the left, the previous on one to the right', () => {
        expect(weekSwipeStep(-60, 0)).toBe(1);
        expect(weekSwipeStep(60, 0)).toBe(-1);
    });

    it('takes a short flick, but not a short slow push', () => {
        expect(weekSwipeStep(-20, -0.5)).toBe(1);
        expect(weekSwipeStep(20, 0.1)).toBe(0);
        expect(weekSwipeStep(0, 0)).toBe(0);
    });

    it('ignores a flick against the direction travelled', () => {
        expect(weekSwipeStep(-20, 0.5)).toBe(0);
    });
});
