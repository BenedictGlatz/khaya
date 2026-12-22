import { caffeineBedtime, caffeineInBody } from '@core/calculations';
import type { CaffeineIntake } from '@core/calculations';
import { caffeineCurve } from './caffeineCurve';

const NOW = new Date(2026, 11, 22, 15, 0);
const SETTINGS = { halfLifeHours: 5, thresholdMg: 35 };
const SIZE = { width: 320, height: 150 };
const intakeAt = (hour: number, mg: number): CaffeineIntake => ({ id: `${hour}`, at: new Date(2026, 11, 22, hour, 0).toISOString(), mg });

const curveOf = (intakes: CaffeineIntake[]) => {
    const bedtime = caffeineBedtime(caffeineInBody(intakes, NOW, SETTINGS.halfLifeHours), NOW, SETTINGS);
    return caffeineCurve({ intakes, now: NOW, bedtime, settings: SETTINGS }, SIZE);
};
// The places a path goes through.
const pointsOf = (path: string) => [...path.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map(match => ({ x: Number(match[1]), y: Number(match[2]) }));

describe('caffeineCurve', () => {
    it('rises steeply at an intake and falls from there, on past now (#391)', () => {
        const { pastPath, forecastPath, now } = curveOf([intakeAt(9, 200)]);
        const past = pointsOf(pastPath);
        const peak = past.reduce((highest, point) => (point.y < highest.y ? point : highest));
        const before = past[past.indexOf(peak) - 1]!;
        expect(before.x).toBeCloseTo(peak.x, 1);
        expect(before.y).toBe(124);

        const forecast = pointsOf(forecastPath);
        expect(forecast[0]!.x).toBeCloseTo(now.x, 0);
        expect(past.at(-1)!.x).toBeCloseTo(now.x, 0);
        for (let index = 1; index < forecast.length; index++) {
            expect(forecast[index]!.y).toBeGreaterThanOrEqual(forecast[index - 1]!.y);
        }
    });

    it('marks the bedtime where the curve meets the threshold, and none when low enough', () => {
        const { bedtime, thresholdY, now } = curveOf([intakeAt(14, 200)]);
        expect(Math.abs(bedtime!.y - thresholdY)).toBeLessThan(1);
        expect(bedtime!.x).toBeGreaterThan(now.x);
        expect(curveOf([intakeAt(8, 40)]).bedtime).toBeNull();
    });

    it('reaches past a late bedtime and keeps every label inside', () => {
        const { bedtime, timeTicks, amountTicks } = curveOf([intakeAt(13, 400), intakeAt(15, 400)]);
        expect(bedtime!.x).toBeLessThan(SIZE.width - 46);
        expect(timeTicks.length).toBeGreaterThan(1);
        expect(timeTicks.length).toBeLessThanOrEqual(6);
        for (const tick of timeTicks) {
            expect(tick.position).toBeGreaterThanOrEqual(16);
            expect(tick.position).toBeLessThanOrEqual(SIZE.width - 46);
        }
        expect(amountTicks.length).toBeLessThanOrEqual(4);
    });

    it('labels full hours of the clock', () => {
        expect(curveOf([intakeAt(14, 80)]).timeTicks.map(tick => tick.label)).toEqual(['08:00', '12:00', '16:00', '20:00', '00:00']);
    });
});
