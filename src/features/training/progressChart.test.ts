import type { ProgressPoint } from '@core/training';
import { PROGRESS_PADDING, progressCurve } from './progressChart';

const point = (date: string, kg: number, reps = 8): ProgressPoint => ({ workoutId: date, date, kg, reps, minutes: 0, km: 0, seconds: 0, sets: [] });
const { left, right, top, bottom } = PROGRESS_PADDING;
const size = { width: 100 + left + right, height: 50 + top + bottom };

describe('progressCurve', () => {
    it('places the workouts by date, the heaviest at the top', () => {
        const curve = progressCurve([point('2026-12-01', 60), point('2026-12-03', 80), point('2026-12-11', 70)], 'kg', size);
        expect(curve.dots).toEqual([{ x: left, y: top + 50 }, { x: left + 20, y: top }, { x: left + 100, y: top + 25 }]);
        expect(curve.ticks.map(tick => tick.value)).toEqual([80, 60]);
        expect(curve.path.startsWith(`M${left.toFixed(1)}`)).toBe(true);
    });

    it('runs through the middle when nothing changed, side by side on one day', () => {
        const curve = progressCurve([point('2026-12-01', 60), point('2026-12-01', 70)], 'reps', size);
        expect(curve.dots).toEqual([{ x: left, y: top + 25 }, { x: left + 100, y: top + 25 }]);
        expect(curve.ticks).toHaveLength(1);
    });
});
