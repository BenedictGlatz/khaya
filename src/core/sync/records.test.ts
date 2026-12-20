import {
    WHOLE_ENTRY,
    changedRecordIds,
    entriesToRecords,
    joinEntry,
    recordId,
    recordsToEntries,
    splitEntry,
    splitRecordId,
} from './records';

const INGREDIENTS = '@fit_fuel_ingredients';
const MEAL_PLANS = '@fit_fuel_meal_plans';
const PROFILE = '@fit_fuel_user_profile';

describe('record ids', () => {
    it('round-trip key and part', () => {
        expect(splitRecordId(recordId(INGREDIENTS, '17'))).toEqual({ key: INGREDIENTS, part: '17' });
        expect(splitRecordId(recordId(PROFILE, WHOLE_ENTRY))).toEqual({ key: PROFILE, part: WHOLE_ENTRY });
    });
});

describe('splitEntry and joinEntry', () => {
    it('splits a list by id and joins it back in creation order', () => {
        const list = [{ id: 1700000000002, name: 'Rice' }, { id: 1700000000001, name: 'Oats' }];
        const parts = splitEntry(INGREDIENTS, JSON.stringify(list));
        expect([...parts.keys()]).toEqual(['1700000000002', '1700000000001']);
        expect(JSON.parse(joinEntry(INGREDIENTS, parts) ?? '')).toEqual([list[1], list[0]]);
    });

    it('carries a dish picture inside its dish record, unchanged (#288)', () => {
        const picture = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="4" fill="#E2B067"/></svg>';
        const dishes = [{ id: 7, name: 'Muesli', image: picture }, { id: 8, name: 'Toast', image: null }];
        const parts = splitEntry('@fit_fuel_dishes', JSON.stringify(dishes));
        expect(JSON.parse(parts.get('7') ?? '').image).toBe(picture);
        expect(JSON.parse(joinEntry('@fit_fuel_dishes', parts) ?? '')).toEqual(dishes);
    });

    it('splits a map by key and joins it back', () => {
        const plans = { '2026-12-14': { breakfast: [] }, '2026-12-13': { lunch: [] } };
        const parts = splitEntry(MEAL_PLANS, JSON.stringify(plans));
        expect(parts.get('2026-12-13')).toBe(JSON.stringify({ lunch: [] }));
        expect(JSON.parse(joinEntry(MEAL_PLANS, parts) ?? '')).toEqual(plans);
    });

    it('keeps any other entry whole', () => {
        const profile = JSON.stringify({ name: 'Test' });
        expect(splitEntry(PROFILE, profile)).toEqual(new Map([[WHOLE_ENTRY, profile]]));
        expect(joinEntry(PROFILE, new Map([[WHOLE_ENTRY, profile]]))).toBe(profile);
    });

    it('keeps a list whole that it cannot split safely', () => {
        expect(splitEntry(INGREDIENTS, 'not json').get(WHOLE_ENTRY)).toBe('not json');
        const noIds = JSON.stringify([{ name: 'x' }]);
        expect(splitEntry(INGREDIENTS, noIds).get(WHOLE_ENTRY)).toBe(noIds);
    });

    it('gives items sharing an id records of their own, and joins them back in order', () => {
        const list = JSON.stringify([{ id: 1, name: 'a' }, { id: 2, name: 'b' }, { id: 1, name: 'c' }, { id: 1, name: 'd' }]);
        const parts = splitEntry(INGREDIENTS, list);
        expect([...parts.keys()]).toEqual(['1', '2', '1~2', '1~3']);
        expect(JSON.parse(joinEntry(INGREDIENTS, parts) ?? '').map((item: { name: string }) => item.name)).toEqual(['a', 'c', 'd', 'b']);
    });

    it('keeps the whole list when another device changes one item of a list with a shared id (#224)', () => {
        const list = JSON.stringify([{ id: 1, name: 'a' }, { id: 1, name: 'c' }, { id: 2, name: 'b' }]);
        const parts = new Map(splitEntry(INGREDIENTS, list));
        // Another device renamed item 2; its record replaces this one's.
        parts.set('2', JSON.stringify({ id: 2, name: 'B' }));
        expect(JSON.parse(joinEntry(INGREDIENTS, parts) ?? '').map((item: { name: string }) => item.name)).toEqual(['a', 'c', 'B']);
        expect(parts.has(WHOLE_ENTRY)).toBe(false);
    });

    it('removes an entry with no records left', () => {
        expect(joinEntry(INGREDIENTS, new Map())).toBeNull();
        expect(joinEntry(PROFILE, new Map())).toBeNull();
    });

    it('orders numeric ids before text ids', () => {
        const parts = new Map([['b_2', '{"id":"b_2"}'], ['10', '{"id":10}'], ['9', '{"id":9}']]);
        expect(JSON.parse(joinEntry('@fit_fuel_week_presets', parts) ?? '').map((item: { id: unknown }) => item.id)).toEqual([9, 10, 'b_2']);
    });
});

describe('entriesToRecords and recordsToEntries', () => {
    const entries = {
        [INGREDIENTS]: JSON.stringify([{ id: 1, name: 'Oats' }, { id: 2, name: 'Rice' }]),
        [PROFILE]: JSON.stringify({ name: 'Test' }),
    };

    it('rebuild the entries a change touched', () => {
        const records = entriesToRecords(entries);
        expect(records.size).toBe(3);
        records.delete(recordId(INGREDIENTS, '1'));
        const rebuilt = recordsToEntries(records, [INGREDIENTS, '@fit_fuel_dishes']);
        expect(JSON.parse(rebuilt[INGREDIENTS] ?? '')).toEqual([{ id: 2, name: 'Rice' }]);
        expect(rebuilt['@fit_fuel_dishes']).toBeNull();
        expect(PROFILE in rebuilt).toBe(false);
    });
});

describe('changedRecordIds', () => {
    it('finds added, changed and removed records', () => {
        const before = new Map([['a', '1'], ['b', '2'], ['c', '3']]);
        const after = new Map([['a', '1'], ['b', '20'], ['d', '4']]);
        expect(changedRecordIds(after, before).sort()).toEqual(['b', 'c', 'd']);
    });
});
