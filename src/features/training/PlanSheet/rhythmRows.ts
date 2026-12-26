// The rows of a rhythm and where their signs stand on the line beside them (#511).
import { rhythmGroups } from '@core/training';
import type { RhythmStep, TrainingDay } from '@core/training';

/** The heights of the rows: a day's first training, another of the same day, its rest days, and the button that adds one. */
export const ROW_HEIGHTS = { lead: 58, also: 52, rest: 52, addRest: 40 } as const;

/** One training of a rhythm in the list. */
export interface RhythmRow {
    day: TrainingDay;
    /** The first training of its day, which has the rest days, and that day's number from 1. */
    lead: TrainingDay;
    number: number;
    /** Whether the day ends with it, so that the rest days follow. */
    isLast: boolean;
    /** Every training of the day. */
    group: readonly TrainingDay[];
}

/** A sign on the line: a day's number, a dot, or a moon. */
export interface RailNode {
    kind: 'day' | 'also' | 'rest';
    /** Its middle, from the top of the list. */
    y: number;
    number?: number;
    isToday: boolean;
}

/**
 * The trainings of a rhythm as rows.
 * @param days - The plan's trainings
 * @returns A row for each, in their order
 */
export const rhythmRows = (days: readonly TrainingDay[]): RhythmRow[] =>
    rhythmGroups(days).flatMap((group, index) => group.map((day, place) => ({ day, lead: group[0], number: index + 1, isLast: place === group.length - 1, group })));

/**
 * The signs along the line beside the rows.
 * @param rows - The rows
 * @param today - What the rhythm has for today
 * @returns The signs from the top, and the height of all rows
 */
export const railNodes = (rows: readonly RhythmRow[], today: RhythmStep | null): { nodes: RailNode[]; height: number } => {
    const nodes: RailNode[] = [];
    let top = 0;
    const add = (node: Omit<RailNode, 'y'>, height: number): void => {
        nodes.push({ ...node, y: top + height / 2 });
        top += height;
    };
    for (const { day, lead, number, isLast } of rows) {
        const isTodaysDay = today?.day.id === lead.id;
        const isLead = day.id === lead.id;
        add(isLead ? { kind: 'day', number, isToday: isTodaysDay && today.rest === 0 } : { kind: 'also', isToday: false }, isLead ? ROW_HEIGHTS.lead : ROW_HEIGHTS.also);
        if (!isLast) continue;
        if ((lead.restAfter ?? 0) > 0) add({ kind: 'rest', isToday: isTodaysDay && today.rest > 0 }, ROW_HEIGHTS.rest);
        else top += ROW_HEIGHTS.addRest;
    }
    return { nodes, height: top };
};
