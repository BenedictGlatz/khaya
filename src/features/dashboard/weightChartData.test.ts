import type { WeightHistory } from '@core/storage/types';
import { chartGeometry, latestChange, latestWeight, monthKeyOf, toChartPoints, trendEnd } from './weightChartData';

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
        { date: '2026-12-13', weight: 95 },
        { date: '2026-12-14', weight: 97.2 },
        { date: '2026-12-16', weight: 97 },
        { date: '2026-12-18', weight: 95.6 },
    ];
    const geometry = chartGeometry(points, { width: 320, height: 150 }, point => point.date.slice(8));

    it('draws the curve from the left edge to the right of the plot', () => {
        expect(geometry.linePath.startsWith('M 10.0 ')).toBe(true);
        expect(geometry.end.x).toBeCloseTo(320 - 34);
    });

    it('closes the area down to the bottom of the plot', () => {
        expect(geometry.plotBottom).toBe(124);
        expect(geometry.areaPath.endsWith('L 286.0 124 L 10.0 124 Z')).toBe(true);
    });

    it('sets the weigh-ins by their dates, not one after the other', () => {
        // 14.12. is one day after the first, 16.12. three: three times as far along.
        const [first, second, third] = geometry.xTicks;
        if (!first || !second || !third) throw new Error('labels missing');
        expect(third.position - first.position).toBeCloseTo(3 * (second.position - first.position));
    });

    it('draws a grid line per whole kilo between the weights', () => {
        expect(geometry.yTicks.map(tick => tick.label)).toEqual(['95', '96', '97']);
    });

    it('labels each of a few weigh-ins, and five of many', () => {
        expect(geometry.xTicks.map(tick => tick.label)).toEqual(['13', '14', '16', '18']);
        const many = Array.from({ length: 30 }, (_, day) => ({ date: `2026-11-${String(day + 1).padStart(2, '0')}`, weight: 96 + (day % 3) / 10 }));
        expect(chartGeometry(many, { width: 320, height: 150 }, point => point.date).xTicks).toHaveLength(5);
    });
});

describe('the forecast in the chart (#333)', () => {
    const points = [{ date: '2026-12-01', weight: 82 }, { date: '2026-12-11', weight: 81 }];
    const forecast = [
        { date: '2026-12-11', weight: 81, phaseEnd: false },
        { date: '2026-12-21', weight: 78, phaseEnd: true },
    ];
    const geometry = chartGeometry(points, { width: 320, height: 150 }, point => point.date.slice(8), forecast);

    it('runs from the end of the curve to the right edge, within the grid', () => {
        expect(geometry.end.x).toBeCloseTo((10 + 286) / 2);
        expect(geometry.forecastPath).toBe(`M ${geometry.end.x.toFixed(1)} ${geometry.end.y.toFixed(1)} L 286.0 ${geometry.phaseEnds[0]?.y.toFixed(1)}`);
        expect(geometry.phaseEnds[0]?.y).toBeLessThan(geometry.plotBottom);
    });

    it('labels its end, and leaves out labels without room', () => {
        expect(geometry.xTicks.map(tick => tick.label)).toEqual(['01', '11', '21']);
        const close = chartGeometry([...points, { date: '2026-12-12', weight: 81 }], { width: 320, height: 150 }, point => point.date.slice(8), forecast);
        expect(close.xTicks.map(tick => tick.label)).toEqual(['01', '12', '21']);
    });

    it('starts where the trend ends', () => {
        expect(trendEnd(points)).toEqual({ date: '2026-12-11', weight: 81 });
        expect(trendEnd(points.slice(0, 1))).toBeNull();
    });
});
