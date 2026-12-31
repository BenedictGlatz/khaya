import { DEFAULT_SUNSCREEN_MONTHS, readSunscreenMonths, readTick, tickState, toggledTick } from './tickCards';

describe('the cards that are one tick a day', () => {
    it('reads what the user said, and nothing else', () => {
        expect(readTick({ contacts: true, smokeFree: false }, 'contacts')).toBe(true);
        expect(readTick({ contacts: true, smokeFree: false }, 'smoking')).toBe(false);
        expect(readTick({ sunscreen: 'yes' }, 'sunscreen')).toBeNull();
        expect(readTick(undefined, 'sunscreen')).toBeNull();
    });

    it('waits while active and ticks itself off while passive, but what was said counts first', () => {
        expect([tickState(null, false), tickState(null, true)]).toEqual(['open', 'assumed']);
        expect([tickState(true, true), tickState(true, false)]).toEqual(['done', 'done']);
        expect([tickState(false, true), tickState(false, false)]).toEqual(['missed', 'missed']);
    });

    it('takes a tick away and gives it back', () => {
        // Active: open, done, open; a no becomes a yes.
        expect([toggledTick(null, false), toggledTick(true, false), toggledTick(false, false)]).toEqual([true, null, true]);
        // Passive: by itself, not today, by itself.
        expect([toggledTick(null, true), toggledTick(false, true), toggledTick(true, true)]).toEqual([false, null, false]);
    });

    it('keeps the months of the sunscreen in the order of the year', () => {
        expect(readSunscreenMonths(null)).toEqual(DEFAULT_SUNSCREEN_MONTHS);
        expect(readSunscreenMonths([9, 4, 4, 13, 'x'])).toEqual([4, 9]);
        expect(readSunscreenMonths([])).toEqual([]);
    });
});
