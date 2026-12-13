import type { WeightHistory } from '@core/storage/types';
import { chartGeometry, latestChange, latestWeight, monthKeyOf, toChartPoints } from './weightChartData';

const record = (weight: number) => ({ weight, timestamp: '2026-01-01T08:00:00.000Z' });

describe('toChartPoints', () => {
    const today = new Date(2026, 11, 13);
    const history: WeightHistory = {
        '2026-12-10': record(80),
        '2026-11-01': record(82),
        '2026-11-20': record(81),
        '2026-12-01': record(80.5),
        '2025-06-15': record(85),
    };

    it('shows the last 30 days in the month view, oldest first', () => {
        expect(toChartPoints(history, 'month', today).map(point => point.date))
            .toEqual(['2026-11-20', '2026-12-01', '2026-12-10']);
    });

    it('shows the last weigh-in of each month in the year view', () => {
        expect(toChartPoints(history, 'year', today).map(point => point.date))
            .toEqual(['2025-06-15', '2026-11-20', '2026-12-10']);
    });

    it('keeps at most twelve months', () => {
        const longHistory: WeightHistory = {};
        for (let month = 1; month <= 12; month += 1) {
            longHistory[`2025-${String(month).padStart(2, '0')}-01`] = record(80);
            longHistory[`2026-${String(month).padStart(2, '0')}-01`] = record(80);
        }
        const points = toChartPoints(longHistory, 'year', today);
        expect(points).toHaveLength(12);
        expect(points[0]?.date).toBe('2026-01-01');
    });
});

describe('latestChange and latestWeight', () => {
    it('compares the newest weigh-in with the one before', () => {
        const history = { '2026-12-01': record(80.3), '2026-12-10': record(79.9) };
        expect(latestChange(history)).toBe(-0.4);
        expect(latestWeight(history)).toBe(79.9);
    });

    it('is 0 and null without enough weigh-ins', () => {
        expect(latestChange({ '2026-12-01': record(80) })).toBe(0);
        expect(latestWeight({})).toBeNull();
    });
});

describe('monthKeyOf', () => {
    it('names the month of a date', () => {
        expect(monthKeyOf('2026-03-31')).toBe('mar');
        expect(monthKeyOf('2026-12-01')).toBe('dec');
    });
});

describe('chartGeometry', () => {
    const points = [
        { date: '2026-12-01', weight: 80 },
        { date: '2026-12-05', weight: 81 },
        { date: '2026-12-10', weight: 79 },
    ];
    const geometry = chartGeometry(points, 'month', { width: 300, height: 180 }, point => point.date.slice(8));

    it('draws the line from the left padding to the right edge', () => {
        expect(geometry.linePath.startsWith('M 48 ')).toBe(true);
        expect(geometry.linePath.split(' L ')).toHaveLength(3);
        expect(geometry.linePath.endsWith('290 ' + geometry.linePath.split(' ').pop())).toBe(true);
    });

    it('closes the area down to the baseline', () => {
        expect(geometry.areaPath.startsWith('M 48 142 L')).toBe(true);
        expect(geometry.areaPath.endsWith('L 290 142 Z')).toBe(true);
    });

    it('spans the weights with a kilogram to spare on six grid lines', () => {
        expect(geometry.yTicks.map(tick => tick.label)).toEqual(['78.0', '78.8', '79.6', '80.4', '81.2', '82.0']);
    });

    it('labels the points it has room for', () => {
        expect(geometry.xTicks.map(tick => tick.label)).toEqual(['01', '05', '10']);
    });
});
