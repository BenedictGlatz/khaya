/**
 * Puts Apple Health's sleep samples together to nights (#530, ADR 0075). A night comes as many samples that
 * overlap: in bed, awake, core, deep and REM sleep, and possibly those of a second app.
 */
import type { HealthSleepNight } from '@core/utils/sleep';

const MINUTE_MS = 60 * 1000;
/** Being awake longer than this ends the sleep: what follows is another one, such as a nap. */
export const MAX_AWAKE_MS = 2 * 60 * MINUTE_MS;

// Where the date ends and the clock time lies in "2026-12-28T23:10:00+01:00".
const DATE_LENGTH = 10;
const CLOCK_START = 11;
const CLOCK_END = 16;

// The kinds that are no sleep, in the phone's language or as HealthKit's numbers (0 in bed, 2 awake).
const NOT_ASLEEP = /bed|bett|awake|wach|^[02]$/i;

/** One moment as the phone wrote it, and as a point in time to compare and measure with. */
export interface Moment {
    /** Local time with its offset, as '2026-12-28T23:10:00+01:00'. */
    text: string;
    ms: number;
}

/** One sample of Apple Health. */
export interface SleepSample {
    start: Moment;
    end: Moment;
    /** What it says, such as "REM"; absent when the Shortcut does not send it. */
    kind?: string;
}

/** A night, with the minutes from falling asleep to waking up. */
export interface MergedNight extends HealthSleepNight {
    span: number;
}

/** Samples close to each other, with the time asleep in them. */
interface SleepBlock {
    start: Moment;
    end: Moment;
    asleepMs: number;
}

// Joins samples to blocks. Time that several samples cover counts once.
const toBlocks = (samples: readonly SleepSample[]): SleepBlock[] => {
    const sorted = [...samples].sort((a, b) => a.start.ms - b.start.ms);
    const blocks: SleepBlock[] = [];
    for (const { start, end } of sorted) {
        const block = blocks[blocks.length - 1];
        if (!block || start.ms - block.end.ms > MAX_AWAKE_MS) {
            blocks.push({ start, end, asleepMs: end.ms - start.ms });
        } else if (end.ms > block.end.ms) {
            block.asleepMs += end.ms - Math.max(start.ms, block.end.ms);
            block.end = end;
        }
    }
    return blocks;
};

/**
 * Finds each day's night in the samples: from the first falling asleep to the last waking up of the longest
 * sleep that ended that day. The day and the clock times are the ones the phone wrote.
 * @param samples - The samples in any order, all with a kind or none
 * @returns One night per day of waking up, the oldest first
 */
export const mergeSleepSamples = (samples: readonly SleepSample[]): MergedNight[] => {
    const asleep = samples.filter(({ kind, start, end }) => end.ms > start.ms && !(kind !== undefined && NOT_ASLEEP.test(kind)));
    const longest = new Map<string, SleepBlock>();
    for (const block of toBlocks(asleep)) {
        const date = block.end.text.slice(0, DATE_LENGTH);
        const known = longest.get(date);
        if (!known || block.asleepMs > known.asleepMs) longest.set(date, block);
    }
    // Without the kinds, time in bed or awake may be among the samples: then only the two times are sure.
    const knowsKinds = samples.some(sample => sample.kind !== undefined);
    return [...longest]
        .map(([date, { start, end, asleepMs }]) => ({
            date,
            asleep: start.text.slice(CLOCK_START, CLOCK_END),
            awake: end.text.slice(CLOCK_START, CLOCK_END),
            ...(knowsKinds ? { minutes: Math.round(asleepMs / MINUTE_MS) } : {}),
            span: Math.round((end.ms - start.ms) / MINUTE_MS),
        }))
        // Less than a minute, or a full day round: nothing a clock time can tell.
        .filter(night => night.asleep !== night.awake)
        .sort((a, b) => (a.date < b.date ? -1 : 1));
};
