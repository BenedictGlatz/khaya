import { DEFAULT_TAB_ORDER, orderTabIds } from './tabOrder';

describe('orderTabIds', () => {
    it('uses the default order when nothing is saved', () => {
        expect(orderTabIds(null)).toEqual(DEFAULT_TAB_ORDER);
    });

    it('keeps a rearranged order, drops unknown ids and adds the tabs it lacks at their place', () => {
        expect(orderTabIds(['home', 'gone', 'planner', 'home'])).toEqual(['home', 'training', 'planner', 'dishes', 'pantry']);
    });

    it('puts the training first in an order saved before it existed (#457)', () => {
        expect(orderTabIds(['planner', 'home', 'dishes', 'pantry'])).toEqual(DEFAULT_TAB_ORDER);
    });

    it('puts the pantry where the ingredients were (#448)', () => {
        expect(orderTabIds(['ingredients', 'planner', 'home', 'cart', 'dishes'])).toEqual(['pantry', 'training', 'planner', 'home', 'dishes']);
    });
});
