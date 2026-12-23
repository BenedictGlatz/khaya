import { DEFAULT_TAB_ORDER, orderTabIds } from './tabOrder';

describe('orderTabIds', () => {
    it('uses the default order when nothing is saved', () => {
        expect(orderTabIds(null)).toEqual(DEFAULT_TAB_ORDER);
    });

    it('keeps a rearranged order, drops unknown ids and appends tabs it lacks', () => {
        expect(orderTabIds(['home', 'gone', 'planner', 'home'])).toEqual(['home', 'planner', 'dishes', 'pantry']);
    });

    it('puts the pantry where the ingredients were (#448)', () => {
        expect(orderTabIds(['ingredients', 'planner', 'home', 'cart', 'dishes'])).toEqual(['pantry', 'planner', 'home', 'dishes']);
    });
});
