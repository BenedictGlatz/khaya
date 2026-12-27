// The rows of a rhythm and where their signs stand on the line beside them (#511).
import { rhythmGroups } from '@core/training';
import type { RhythmStep, TrainingDay } from '@core/training';

/** The heights of the rows: a day's first training, another of the same day, and its rest days. */
export const ROW_HEIGHTS = { lead: 68, also: 56, rest: 48 } as const;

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

/** A sign on the line: a day's key or a ring for its rest. */
export interface RailNode {
    kind: 'day' | 'rest';
    /** Its middle, from the top of the list. */
    y: number;
    /** The day it belongs to. */
    lead: TrainingDay;
    number: number;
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
    for (const { day, lead, number, isLast } of rows) {
        const isTodaysDay = today?.day.id === lead.id;
        const isLead = day.id === lead.id;
        if (isLead) nodes.push({ kind: 'day', y: top + ROW_HEIGHTS.lead / 2, lead, number, isToday: isTodaysDay && today.rest === 0 });
        top += isLead ? ROW_HEIGHTS.lead : ROW_HEIGHTS.also;
        if (isLast && (lead.restAfter ?? 0) > 0) {
            nodes.push({ kind: 'rest', y: top + ROW_HEIGHTS.rest / 2, lead, number, isToday: isTodaysDay && today.rest > 0 });
            top += ROW_HEIGHTS.rest;
        }
    }
    return { nodes, height: top };
};
