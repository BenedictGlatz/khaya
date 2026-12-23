import { pantryViewOn, readPantryChoice } from './pantryView';

// A Saturday.
const SATURDAY = '2026-12-26';
const SUNDAY = '2026-12-27';
const SATURDAYS = 6;

describe('pantryViewOn', () => {
    it('shows the view chosen last, and the ingredients at first', () => {
        expect(pantryViewOn(null, SUNDAY, SATURDAYS)).toBe('ingredients');
        expect(pantryViewOn({ view: 'shopping', on: SATURDAY }, SUNDAY, SATURDAYS)).toBe('shopping');
        expect(pantryViewOn({ view: 'ingredients', on: SATURDAY }, SUNDAY, SATURDAYS)).toBe('ingredients');
    });

    it('shows the list on the shopping day, until another view is chosen that day', () => {
        expect(pantryViewOn(null, SATURDAY, SATURDAYS)).toBe('shopping');
        expect(pantryViewOn({ view: 'ingredients', on: '2026-12-25' }, SATURDAY, SATURDAYS)).toBe('shopping');
        expect(pantryViewOn({ view: 'ingredients', on: SATURDAY }, SATURDAY, SATURDAYS)).toBe('ingredients');
    });

    it('knows no shopping day before the profile is loaded', () => {
        expect(pantryViewOn(null, SATURDAY, null)).toBe('ingredients');
    });
});

describe('readPantryChoice', () => {
    it('reads what was stored, and nothing else', () => {
        expect(readPantryChoice('{"view":"shopping","on":"2026-12-26"}')).toEqual({ view: 'shopping', on: SATURDAY });
        for (const wrong of [null, '', 'x', 'null', '{"view":"cart","on":"2026-12-26"}', '{"view":"shopping"}']) {
            expect(readPantryChoice(wrong)).toBeNull();
        }
    });
});
