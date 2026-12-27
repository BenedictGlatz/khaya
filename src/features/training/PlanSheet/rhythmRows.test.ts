import type { TrainingDay } from '@core/training';
import { railNodes, rhythmRows } from './rhythmRows';

const day = (id: string, more: Partial<TrainingDay> = {}): TrainingDay => ({ id, name: id, exercises: [], ...more });
const boxing = day('boxing', { restAfter: 1 });
const rows = rhythmRows([day('arms'), boxing, day('stretching', { sameDay: true })]);

describe('rhythmRows', () => {
    it('numbers the days, not the trainings, and puts the rest after the last training of a day', () => {
        expect(rows.map(row => [row.day.id, row.lead.id, row.number, row.isLast])).toEqual([
            ['arms', 'arms', 1, true], ['boxing', 'boxing', 2, false], ['stretching', 'boxing', 2, true],
        ]);
    });

    it('puts a key beside the first training of each day, and a ring beside its rest', () => {
        const { nodes, height } = railNodes(rows, { day: boxing, rest: 0 });
        expect(nodes).toEqual([
            { kind: 'day', number: 1, lead: rows[0]?.lead, y: 34, isToday: false },
            { kind: 'day', number: 2, lead: boxing, y: 102, isToday: true },
            { kind: 'rest', number: 2, lead: boxing, y: 216, isToday: false },
        ]);
        expect(height).toBe(240);
    });

    it('marks the rest when that is today', () => {
        expect(railNodes(rows, { day: boxing, rest: 1 }).nodes.filter(node => node.isToday).map(node => node.kind)).toEqual(['rest']);
        expect(railNodes([], null)).toEqual({ nodes: [], height: 0 });
    });
});
