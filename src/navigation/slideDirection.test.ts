import type { Animated } from 'react-native';
import type { TabId } from '@shared/BottomNav';
import { coveredShift, exitSide, resetSlide, sideOfTab, slideTowards } from './slideDirection';

const ORDER: TabId[] = ['planner', 'cart', 'home', 'dishes', 'ingredients'];
const valueOf = (value: Animated.Value): number => (value as unknown as { __getValue: () => number }).__getValue();

describe('slideDirection', () => {
    afterEach(resetSlide);

    it('knows on which side a tab lies', () => {
        expect(sideOfTab(ORDER, 'home', 'dishes')).toBe(1);
        expect(sideOfTab(ORDER, 'home', 'planner')).toBe(-1);
        expect(sideOfTab(ORDER, 'home', 'home')).toBe(0);
    });

    it('leaves to the left for a tab on the right, which comes in from the right', () => {
        slideTowards(1);
        expect(valueOf(exitSide)).toBe(-1);
        expect(valueOf(coveredShift)).toBe(1);
    });

    it('leaves to the right for a tab on the left, which comes in from the left', () => {
        slideTowards(-1);
        expect(valueOf(exitSide)).toBe(1);
        expect(valueOf(coveredShift)).toBe(-1);
    });

    it('goes back the way it came for the same tab, and after a reset', () => {
        slideTowards(1);
        resetSlide();
        expect(valueOf(exitSide)).toBe(1);
        expect(valueOf(coveredShift)).toBeCloseTo(-0.3);
    });
});
