import { readWeekdays, toggleWeekday, weekdayOf } from './weekdays';

describe('weekdays', () => {
    it('reads a stored list, each day once and in order, and nothing else', () => {
        expect(readWeekdays([6, 2, 2, 9, 'Mon', null])).toEqual([2, 6]);
        for (const nonsense of [null, undefined, 3, '2']) expect(readWeekdays(nonsense)).toEqual([]);
    });

    it('switches a day on and off', () => {
        expect(toggleWeekday([2, 6], 4)).toEqual([2, 4, 6]);
        expect(toggleWeekday([2, 6], 2)).toEqual([6]);
    });

    it('knows the weekday of a date', () => {
        expect(weekdayOf('2026-12-20')).toBe(0);
        expect(weekdayOf('2026-12-22')).toBe(2);
    });
});
