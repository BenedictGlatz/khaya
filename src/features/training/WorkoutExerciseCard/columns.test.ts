import { stepped } from './columns';

describe('stepped', () => {
    const weight = { step: 2.5, max: 999 };

    it('goes up and down by the step, also from a typed value', () => {
        expect(stepped(weight, 55, 1)).toBe(57.5);
        expect(stepped(weight, 57.5, -1)).toBe(55);
        expect(stepped(weight, 21.25, 1)).toBe(23.75);
    });

    it('starts from nothing and goes back to it', () => {
        expect(stepped(weight, null, 1)).toBe(2.5);
        expect(stepped(weight, 2.5, -1)).toBeNull();
        expect(stepped(weight, null, -1)).toBeNull();
    });

    it('stays below the most', () => {
        expect(stepped(weight, 998, 1)).toBe(998);
    });
});
