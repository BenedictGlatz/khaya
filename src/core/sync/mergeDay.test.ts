import { mergeRecord } from './mergeDay';

const DAILY = '@fit_fuel_daily_data';

// Merges three versions of a day and reads the result.
const merge = (base: unknown, local: unknown, remote: unknown, isLocalNewer = true): unknown => {
    const text = mergeRecord(DAILY, { base: base === undefined ? undefined : JSON.stringify(base), local: JSON.stringify(local), remote: JSON.stringify(remote) }, isLocalNewer);
    return text === null ? null : JSON.parse(text);
};
const coffee = { id: 'coffee', at: '2026-12-30T07:00:00.000Z', mg: 90 };
const tea = { id: 'tea', at: '2026-12-30T14:00:00.000Z', mg: 50 };
const espresso = { id: 'espresso', at: '2026-12-30T12:00:00.000Z', mg: 80 };

describe('mergeRecord', () => {
    it('takes each field from the side that changed it, also when it was removed', () => {
        expect(merge({ waterGlasses: 3, stressLevel: 2, saunaDay: true }, { waterGlasses: 4, stressLevel: 2 }, { waterGlasses: 3, stressLevel: 5, saunaDay: true }, false))
            .toEqual({ waterGlasses: 4, stressLevel: 5 });
        expect(merge(undefined, { waterGlasses: 1 }, { stressLevel: 5 })).toEqual({ waterGlasses: 1, stressLevel: 5 });
    });

    it('adds up glasses noted on both sides, never below none', () => {
        expect(merge({ waterGlasses: 3 }, { waterGlasses: 4 }, { waterGlasses: 5 })).toEqual({ waterGlasses: 6 });
        expect(merge(undefined, { waterGlasses: 1 }, { waterGlasses: 2 })).toEqual({ waterGlasses: 3 });
        expect(merge({ waterGlasses: 3 }, { waterGlasses: 0 }, { waterGlasses: 1 })).toEqual({ waterGlasses: 0 });
    });

    it('keeps the caffeine added on either side and drops what either side deleted', () => {
        expect(merge({ caffeineIntakes: [coffee] }, { caffeineIntakes: [coffee, tea] }, { caffeineIntakes: [coffee, espresso] })).toEqual({ caffeineIntakes: [coffee, espresso, tea] });
        expect(merge({ caffeineIntakes: [coffee] }, {}, { caffeineIntakes: [coffee, espresso] })).toEqual({ caffeineIntakes: [espresso] });
        expect(merge({ caffeineIntakes: [coffee, tea] }, { caffeineIntakes: [coffee] }, { caffeineIntakes: [tea] })).toEqual({});
        // Drinks come together the same way (#568).
        const [wine, beer] = [{ id: 'w', drink: 'wine' }, { id: 'b', drink: 'beerSmall' }];
        expect(merge({}, { alcoholDrinks: [wine] }, { alcoholDrinks: [beer] })).toEqual({ alcoholDrinks: [beer, wine] });
    });

    it('counts the higher steps, so a typed number never hides a measured one', () => {
        expect(merge({ steps: 3000 }, { steps: 9000, healthSteps: 9000 }, { steps: 5000 }, false)).toEqual({ steps: 9000, healthSteps: 9000 });
    });

    it('lets the newer side win for any other field both changed', () => {
        expect(merge({ stressLevel: 3 }, { stressLevel: 4 }, { stressLevel: 5 }, true)).toEqual({ stressLevel: 4 });
        expect(merge({ stressLevel: 3 }, { stressLevel: 4 }, { stressLevel: 5 }, false)).toEqual({ stressLevel: 5 });
    });

    it('gives the account\'s very text when the device has nothing on top', () => {
        const remote = '{"stressLevel":4,"waterGlasses":2}';
        expect(mergeRecord(DAILY, { base: '{}', local: '{"waterGlasses":2}', remote }, true)).toBe(remote);
    });

    it('merges nothing but days, and none it cannot read', () => {
        expect(mergeRecord('@fit_fuel_meal_plans', { base: '{}', local: '{"a":1}', remote: '{"b":1}' }, true)).toBeNull();
        expect(mergeRecord(DAILY, { base: '{}', local: undefined, remote: '{}' }, true)).toBeNull();
        expect(mergeRecord(DAILY, { base: '{}', local: '{oops', remote: '{}' }, true)).toBeNull();
        expect(mergeRecord(DAILY, { base: '{}', local: '[1]', remote: '{}' }, true)).toBeNull();
    });
});
