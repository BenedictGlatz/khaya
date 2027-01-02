import type { ForecastPoint, GoalPhase, PhaseSpan } from '@core/calculations';
import { shortDate } from './weightChartData';
import { CHART_PADDING, chartGeometry } from './weightChartGeometry';
import type { ChartInput } from './weightChartGeometry';

const SIZE = { width: 320, height: 176 };
const LEFT = CHART_PADDING.left;
const RIGHT = SIZE.width - CHART_PADDING.right;
const NAMES: Record<GoalPhase, string[]> = { bulk: ['Bulk'], cut: ['Cut'], maintenance: ['Erhaltung', 'Halten'] };
const layOut = (input: Partial<ChartInput> & Pick<ChartInput, 'points'>) =>
    chartGeometry({ size: SIZE, labelOf: date => date.slice(8), phaseLabelOf: shortDate, namesOf: phase => NAMES[phase], ...input });

describe('chartGeometry', () => {
    const points = [
        { date: '2026-12-13', weight: 95 },
        { date: '2026-12-14', weight: 97.2 },
        { date: '2026-12-16', weight: 97 },
        { date: '2026-12-18', weight: 95.6 },
    ];
    const geometry = layOut({ points });

    it('draws the curve from the left edge to the right of the plot, short of the margin with the weights', () => {
        expect(geometry.linePath.startsWith(`M ${LEFT.toFixed(1)} `)).toBe(true);
        expect(geometry.end?.x).toBeCloseTo(RIGHT);
        expect(geometry.plot.right).toBe(RIGHT);
    });

    it('closes the area down to the bottom of the plot', () => {
        const bottom = SIZE.height - CHART_PADDING.bottom;
        expect(geometry.plot.bottom).toBe(bottom);
        expect(geometry.areaPath.endsWith(`L ${RIGHT.toFixed(1)} ${bottom} L ${LEFT.toFixed(1)} ${bottom} Z`)).toBe(true);
    });

    it('sets the weigh-ins by their dates, not one after the other', () => {
        // Four of them on days 0, 4, 8 and 10 of ten.
        const spread = layOut({ points: ['01', '05', '09', '11'].map(day => ({ date: `2026-12-${day}`, weight: 90 })) });
        const [first, second, third] = spread.xTicks;
        if (!first || !second || !third) throw new Error('labels missing');
        expect(third.position - first.position).toBeCloseTo(2 * (second.position - first.position));
    });

    it('draws a grid line per whole kilo between the weights, and few for a wide range', () => {
        expect(geometry.yTicks.map(tick => tick.weight)).toEqual([95, 96, 97]);
        const wide = layOut({ points: [{ date: '2026-01-01', weight: 70 }, { date: '2026-12-01', weight: 130 }] });
        expect(wide.yTicks.map(tick => tick.weight)).toEqual([80, 100, 120]);
    });

    it('labels each of a few weigh-ins, and five of many', () => {
        expect(geometry.xTicks.map(tick => tick.label)).toEqual(['13', '14', '16', '18']);
        const many = Array.from({ length: 30 }, (_, day) => ({ date: `2026-11-${String(day + 1).padStart(2, '0')}`, weight: 96 + (day % 3) / 10 }));
        expect(layOut({ points: many, labelOf: shortDate }).xTicks).toHaveLength(5);
    });

    it('draws only a ring for a single weigh-in', () => {
        const single = layOut({ points: points.slice(0, 1), plan: [{ date: '2026-12-13', weight: 95, phaseEnd: false }, { date: '2026-12-30', weight: 94, phaseEnd: true }] });
        expect(single.linePath).toBe('');
        expect(single.areaPath).toBe('');
        expect(single.end?.x).toBeCloseTo(LEFT);
    });
});

describe('the plan in the chart (#333, #398)', () => {
    const points = [{ date: '2026-12-01', weight: 82 }, { date: '2026-12-11', weight: 81 }];
    const plan = [
        { date: '2026-12-01', weight: 81.8, phaseEnd: false },
        { date: '2026-12-11', weight: 81.2, phaseEnd: false },
        { date: '2026-12-21', weight: 78, phaseEnd: false },
    ];

    it('runs through the whole chart, beside the curve', () => {
        const geometry = layOut({ points, plan });
        expect(geometry.end?.x).toBeCloseTo((LEFT + RIGHT) / 2);
        expect(geometry.planPath).toMatch(new RegExp(`^M ${LEFT}\\.0 .* L ${RIGHT}\\.0 `));
    });

    it('labels its end, and leaves out labels without room', () => {
        expect(layOut({ points, plan }).xTicks.map(tick => tick.label)).toEqual(['01', '11', '21']);
        const close = layOut({ points: [...points, { date: '2026-12-12', weight: 81 }], plan, labelOf: shortDate });
        expect(close.xTicks.map(tick => tick.label)).toEqual(['01.12.', '12.12.', '21.12.']);
    });

    it('stands alone without a weigh-in, and keeps a label at the edge inside', () => {
        const alone = layOut({ points: [], plan, labelOf: shortDate });
        expect(alone.end).toBeNull();
        expect(alone.xTicks[0]?.position).toBeGreaterThan(LEFT);
        expect(alone.xTicks[0]?.label).toBe('21.12.');
    });
});

describe('the lines between the phases (#611)', () => {
    const points = [{ date: '2026-12-01', weight: 95.9 }, { date: '2027-01-02', weight: 95.6 }];
    const spans: PhaseSpan[] = [
        { phase: 'maintenance', start: '2026-11-01', end: '2027-01-20' },
        { phase: 'cut', start: '2027-01-21', end: '2027-04-14' },
        { phase: 'bulk', start: '2027-04-15', end: '2027-08-04' },
    ];
    const plan: ForecastPoint[] = [
        { date: '2027-01-02', weight: 95.6, phaseEnd: false }, { date: '2027-01-20', weight: 95.6, phaseEnd: true },
        { date: '2027-04-14', weight: 89, phaseEnd: true }, { date: '2027-08-04', weight: 94, phaseEnd: true },
    ];
    const geometry = layOut({ points, plan, spans, labelOf: undefined });

    it('stand where a phase ends, with the date below; the last one ends with the chart', () => {
        expect(geometry.phaseLines).toHaveLength(2);
        expect(geometry.xTicks.map(tick => tick.label)).toEqual(['20.01.', '14.04.', '04.08.']);
        expect(geometry.xTicks[0]?.position).toBeCloseTo(geometry.phaseLines[0] ?? 0);
        // In the middle of the line there, the plan bends.
        expect(geometry.planPath).toContain(`L ${geometry.phaseLines[1]?.toFixed(1)} `);
    });

    it('have the names between them, shorter where it is narrow', () => {
        expect(geometry.phaseNames.map(({ name, isCurrent }) => [name, isCurrent])).toEqual([['Halten', true], ['Cut', false], ['Bulk', false]]);
        const [first, second] = geometry.phaseLines;
        expect(geometry.phaseNames[1]?.position).toBeCloseTo(((first ?? 0) + (second ?? 0)) / 2);
        // Above the plot, which makes room for them.
        expect(geometry.plot.top).toBe(CHART_PADDING.topWithNames);
    });

    it('leave out a name without any room', () => {
        const short: PhaseSpan[] = [{ phase: 'maintenance', start: null, end: '2026-12-10' }, { phase: 'bulk', start: '2026-12-11', end: '2027-08-04' }];
        expect(layOut({ points, plan, spans: short }).phaseNames.map(entry => entry.name)).toEqual(['Bulk']);
    });

    it('mark where the current phase began, too, in any view', () => {
        const began: PhaseSpan[] = [{ phase: 'cut', start: '2026-12-24', end: '2027-03-01' }];
        const month = layOut({ points, spans: began });
        expect(month.phaseLines).toHaveLength(1);
        expect(month.phaseNames.map(entry => entry.name)).toEqual(['Cut']);
        expect(month.xTicks.map(tick => tick.label)).toContain('24.12.');
    });

    it('are none outside the chart, which then needs no names', () => {
        const month = layOut({ points, spans });
        expect(month.phaseLines).toEqual([]);
        expect(month.phaseNames).toEqual([]);
        expect(month.plot.top).toBe(CHART_PADDING.top);
    });
});
