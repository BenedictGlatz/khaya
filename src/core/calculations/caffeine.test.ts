import {
    DEFAULT_CAFFEINE_SETTINGS, caffeineBedtime, caffeineDays, caffeineInBody, formatClockTime,
    normalizeCaffeineSettings, parseCaffeineMg, parsePastClockTime, readCaffeineIntakes,
} from './caffeine';
import type { CaffeineIntake } from './caffeine';

const NOW = new Date(2026, 11, 22, 15, 0);
const hoursAgo = (hours: number, mg: number): CaffeineIntake =>
    ({ id: `${hours}-${mg}`, at: new Date(NOW.getTime() - hours * 3600000).toISOString(), mg });

describe('caffeineInBody', () => {
    it('halves each intake once per half-life and adds them up', () => {
        expect(caffeineInBody([], NOW, 5)).toBe(0);
        expect(caffeineInBody([hoursAgo(0, 80)], NOW, 5)).toBe(80);
        expect(caffeineInBody([hoursAgo(5, 80), hoursAgo(10, 200)], NOW, 5)).toBeCloseTo(90);
        expect(caffeineInBody([hoursAgo(10, 200)], NOW, 10)).toBeCloseTo(100);
    });

    it('leaves out an intake still to come', () => {
        expect(caffeineInBody([hoursAgo(-1, 80)], NOW, 5)).toBe(0);
    });
});

describe('caffeineBedtime', () => {
    it('is when the caffeine has fallen to the threshold', () => {
        // 140 mg halves twice to 35 mg: ten hours.
        expect(caffeineBedtime(140, NOW, { halfLifeHours: 5, thresholdMg: 35 })).toEqual(new Date(2026, 11, 23, 1, 0));
    });

    it('rounds up to five minutes, and is null once low enough', () => {
        const bedtime = caffeineBedtime(100, NOW, DEFAULT_CAFFEINE_SETTINGS);
        // 5 h × log2(100 / 35) = 7 h 34 min
        expect(bedtime).toEqual(new Date(2026, 11, 22, 22, 35));
        expect(caffeineBedtime(35, NOW, DEFAULT_CAFFEINE_SETTINGS)).toBeNull();
    });

    it('comes close to the cut-off times found in studies with the default settings', () => {
        // Gardiner et al. 2023: 107 mg at least 8.8 h, 217.5 mg at least 13.2 h before bed.
        const hoursUntilBed = (mg: number): number =>
            ((caffeineBedtime(mg, NOW, DEFAULT_CAFFEINE_SETTINGS)?.getTime() ?? 0) - NOW.getTime()) / 3600000;
        expect(Math.abs(hoursUntilBed(107) - 8.8)).toBeLessThan(1);
        expect(Math.abs(hoursUntilBed(217.5) - 13.2)).toBeLessThan(1);
    });
});

describe('stored caffeine data', () => {
    it('keeps valid intakes only', () => {
        const at = NOW.toISOString();
        expect(readCaffeineIntakes(undefined)).toEqual([]);
        expect(readCaffeineIntakes([
            { id: 'a', at, mg: 80, drink: 'espresso' }, { id: 'b', at, mg: 60, drink: 'cola' },
            { id: 'c', at: 'noon', mg: 80 }, { id: 'd', at, mg: -5 }, { at, mg: 80 }, null,
        ])).toEqual([{ id: 'a', at, mg: 80, drink: 'espresso' }, { id: 'b', at, mg: 60 }]);
    });

    it('completes the settings and keeps them within the limits', () => {
        expect(normalizeCaffeineSettings(null)).toEqual(DEFAULT_CAFFEINE_SETTINGS);
        expect(normalizeCaffeineSettings({ halfLifeHours: 40, thresholdMg: 'low' })).toEqual({ halfLifeHours: 10, thresholdMg: 35 });
    });
});

describe('typed times and amounts', () => {
    it('reads a time with or without a colon, yesterday if it is still to come today', () => {
        expect(parsePastClockTime('8:30', NOW)).toEqual(new Date(2026, 11, 22, 8, 30));
        expect(parsePastClockTime('0830', NOW)).toEqual(new Date(2026, 11, 22, 8, 30));
        expect(parsePastClockTime('15:00', NOW)).toEqual(NOW);
        expect(parsePastClockTime('23.15', NOW)).toEqual(new Date(2026, 11, 21, 23, 15));
        for (const text of ['', '8', '24:00', '12:60', 'noon']) expect(parsePastClockTime(text, NOW)).toBeNull();
    });

    it('reads a plausible amount', () => {
        expect(parseCaffeineMg('120')).toBe(120);
        expect(parseCaffeineMg('62,5')).toBe(63);
        for (const text of ['', '0', '-5', '5000', 'much']) expect(parseCaffeineMg(text)).toBeNull();
    });

    it('formats a time and names the days that matter', () => {
        expect(formatClockTime(new Date(2026, 11, 22, 7, 5))).toBe('07:05');
        expect(caffeineDays(NOW)).toEqual(['2026-12-22', '2026-12-21', '2026-12-20']);
    });
});
