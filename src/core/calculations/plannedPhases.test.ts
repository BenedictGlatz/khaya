import { MAX_PLANNED_PHASES, datePlannedPhases, normalizePlannedPhases, phaseSpans, startPlannedPhase } from './plannedPhases';
import { toLocalISODate } from '@core/utils/dates';

const TODAY = new Date(2026, 11, 22);

describe('normalizePlannedPhases', () => {
    it('drops what is no phase and keeps the weeks within their limits', () => {
        expect(normalizePlannedPhases(null)).toEqual([]);
        expect(normalizePlannedPhases([{ phase: 'cut', weeks: 8.4 }, { phase: 'nap', weeks: 3 }, 'cut', { phase: 'bulk', weeks: 99 }, { phase: 'bulk' }]))
            .toEqual([{ phase: 'cut', weeks: 8 }, { phase: 'bulk', weeks: 52 }]);
        // A goal of its own stays if it is one; maintenance has none.
        const goal = { kind: 'weight', weight: 89 };
        expect(normalizePlannedPhases([{ phase: 'cut', weeks: 8, goal }, { phase: 'maintenance', weeks: 2, goal }, { phase: 'bulk', weeks: 2, goal: { kind: 'weight' } }]))
            .toEqual([{ phase: 'cut', weeks: 8, goal }, { phase: 'maintenance', weeks: 2 }, { phase: 'bulk', weeks: 2 }]);
        expect(normalizePlannedPhases(Array.from({ length: 9 }, () => ({ phase: 'cut', weeks: 1 })))).toHaveLength(MAX_PLANNED_PHASES);
    });
});

describe('datePlannedPhases', () => {
    const days = (end: Date): string[] => datePlannedPhases([{ phase: 'cut', weeks: 1 }, { phase: 'bulk', weeks: 2 }], end, TODAY)
        .flatMap(entry => [toLocalISODate(entry.start), toLocalISODate(entry.end)]);

    it('lines the phases up behind the current one', () => {
        expect(days(new Date(2026, 11, 31))).toEqual(['2027-01-01', '2027-01-07', '2027-01-08', '2027-01-21']);
    });

    it('starts today when the current phase is over', () => {
        expect(days(new Date(2026, 10, 1))[0]).toBe('2026-12-22');
    });
});

describe('phaseSpans (#611)', () => {
    const start = new Date(2026, 10, 1);
    const spans = (end: Date, weeks: number[] = []) => phaseSpans({
        phase: 'cut', start, end, today: TODAY, planned: datePlannedPhases(weeks.map(count => ({ phase: 'bulk', weeks: count })), end, TODAY),
    });

    it('lists the current phase and the planned ones without a gap', () => {
        expect(spans(new Date(2026, 11, 31), [1])).toEqual([
            { phase: 'cut', start: '2026-11-01', end: '2026-12-31' }, { phase: 'bulk', start: '2027-01-01', end: '2027-01-07' },
        ]);
        expect(phaseSpans({ phase: 'cut', start: null, end: new Date(2026, 11, 31), today: TODAY, planned: [] })).toEqual([{ phase: 'cut', start: null, end: '2026-12-31' }]);
    });

    it('lets a phase past its end run until the next one, or openly', () => {
        expect(spans(new Date(2026, 11, 10), [1]).map(span => span.end)).toEqual(['2026-12-21', '2026-12-28']);
        expect(spans(new Date(2026, 11, 10))).toEqual([{ phase: 'cut', start: '2026-11-01', end: null }]);
    });
});

describe('startPlannedPhase', () => {
    const settings = { goalPhase: 'cut', plannedPhases: [{ phase: 'bulk', weeks: 2 }, { phase: 'cut', weeks: 4 }] };

    it('runs the next phase from today and takes it off the plan', () => {
        expect(startPlannedPhase(settings, 'bulk', TODAY)).toEqual({ start: '2026-12-22', end: '2027-01-04', goal: null, plannedPhases: [{ phase: 'cut', weeks: 4 }] });
    });

    it('takes its goal along (#611)', () => {
        const goal = { kind: 'percent', percent: 15 };
        expect(startPlannedPhase({ ...settings, plannedPhases: [{ phase: 'bulk', weeks: 2, goal }] }, 'bulk', TODAY)).toMatchObject({ goal, plannedPhases: [] });
    });

    it('leaves the plan alone for another phase, the running one, or without a plan', () => {
        expect(startPlannedPhase(settings, 'maintenance', TODAY)).toBeNull();
        expect(startPlannedPhase({ ...settings, goalPhase: 'bulk' }, 'bulk', TODAY)).toBeNull();
        expect(startPlannedPhase(null, 'bulk', TODAY)).toBeNull();
    });
});
