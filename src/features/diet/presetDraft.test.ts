import {
    EMPTY_DRAFT,
    addDraftDish,
    addDraftSnack,
    draftSlots,
    presetSize,
    removeDraftDish,
    removeDraftSnack,
} from './presetDraft';

describe('presetSize', () => {
    it('counts days and dishes', () => {
        expect(presetSize({ '0': { lunch: [1, 2] }, '3': { breakfast: [4], snack1: [5] } })).toEqual({ days: 2, dishes: 4 });
        expect(presetSize({})).toEqual({ days: 0, dishes: 0 });
    });
});

describe('draft dishes', () => {
    it('adds dishes to a slot in order', () => {
        const draft = addDraftDish(addDraftDish(EMPTY_DRAFT, '2', 'lunch', 7), '2', 'lunch', 9);
        expect(draft.days).toEqual({ '2': { lunch: [7, 9] } });
    });

    it('removes one dish and drops slots and days left empty', () => {
        const draft = addDraftDish(addDraftDish(EMPTY_DRAFT, '2', 'lunch', 7), '2', 'lunch', 7);
        const oneLeft = removeDraftDish(draft, '2', 'lunch', 0);
        expect(oneLeft.days).toEqual({ '2': { lunch: [7] } });
        expect(removeDraftDish(oneLeft, '2', 'lunch', 0).days).toEqual({});
    });

    it('does not change the draft it is given', () => {
        const draft = addDraftDish(EMPTY_DRAFT, '0', 'dinner', 1);
        removeDraftDish(draft, '0', 'dinner', 0);
        expect(draft.days).toEqual({ '0': { dinner: [1] } });
        expect(EMPTY_DRAFT.days).toEqual({});
    });
});

describe('draft snacks', () => {
    it('shows main meals first, then the day\'s snacks in order', () => {
        let draft = addDraftSnack(EMPTY_DRAFT, '1');
        draft = addDraftSnack(draft, '1');
        expect(draftSlots(draft, '1')).toEqual(['breakfast', 'lunch', 'dinner', 'snack1', 'snack2', 'supplements']);
        expect(draftSlots(draft, '4')).toEqual(['breakfast', 'lunch', 'dinner', 'supplements']);
    });

    it('removes a snack together with its dishes', () => {
        let draft = addDraftSnack(EMPTY_DRAFT, '1');
        draft = addDraftDish(draft, '1', 'snack1', 3);
        draft = removeDraftSnack(draft, '1', 'snack1');
        expect(draft.days).toEqual({});
        expect(draftSlots(draft, '1')).toEqual(['breakfast', 'lunch', 'dinner', 'supplements']);
    });
});
