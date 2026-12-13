import { DEFAULT_TAB_ORDER, neighbourTab, orderTabIds, swipeStep } from './tabOrder';

describe('orderTabIds', () => {
    it('uses the default order when nothing is saved', () => {
        expect(orderTabIds(null)).toEqual(DEFAULT_TAB_ORDER);
    });

    it('keeps a rearranged order, drops unknown ids and appends tabs it lacks', () => {
        expect(orderTabIds(['home', 'gone', 'planner', 'home'])).toEqual(['home', 'planner', 'cart', 'dishes', 'ingredients']);
    });
});

describe('neighbourTab', () => {
    const order = orderTabIds(['dishes', 'home', 'planner', 'cart', 'ingredients']);

    it('follows the bar as the user arranged it', () => {
        expect(neighbourTab(order, 'home', 'next')).toBe('planner');
        expect(neighbourTab(order, 'home', 'previous')).toBe('dishes');
    });

    it('stops at both ends instead of wrapping around', () => {
        expect(neighbourTab(order, 'dishes', 'previous')).toBeNull();
        expect(neighbourTab(order, 'ingredients', 'next')).toBeNull();
    });
});

describe('swipeStep', () => {
    it('brings the tab on the right when the finger moves left, like turning a page', () => {
        expect(swipeStep(-120, -100)).toBe('next');
        expect(swipeStep(120, 100)).toBe('previous');
    });

    it('takes a short but quick flick', () => {
        expect(swipeStep(-30, -900)).toBe('next');
    });

    it('ignores a short, slow drag and a flick against the drag', () => {
        expect(swipeStep(-30, -100)).toBeNull();
        expect(swipeStep(-30, 900)).toBeNull();
    });
});
