// Changes of a plan that keep its order in one piece: copies, and which trainings of a rhythm share a day (#511).
import { createTrainingId, withDay } from './splits';
import { MAX_REST_DAYS, rhythmGroups } from './schedule';
import { MAX_UNITS_PER_DAY } from './types';
import type { TrainingDay, TrainingSplit } from './types';

type Group = readonly [TrainingDay, ...TrainingDay[]];

/**
 * How many days a plan trains on, whatever the number of trainings.
 * @param split - The plan
 * @returns The days of a rhythm, or the weekdays with a training; the trainings while none has a weekday
 */
export const trainingDayCount = (split: Pick<TrainingSplit, 'days' | 'rhythm'>): number => {
    if (split.rhythm) return rhythmGroups(split.days).length;
    return new Set(split.days.flatMap(day => day.weekdays ?? [])).size || split.days.length;
};

/**
 * A copy of a training with ids of its own, so that changing one leaves the other as it is.
 * @param day - The training
 * @param name - The copy's name
 * @returns The copy, on no weekday yet and, in a rhythm, on a day of its own without rest days
 */
export const copyDay = (day: TrainingDay, name: string): TrainingDay =>
    ({ id: createTrainingId(), name, exercises: day.exercises.map(entry => ({ ...entry, id: createTrainingId() })) });

/**
 * A copy of a plan with ids of its own.
 * @param split - The plan
 * @param name - The copy's name
 * @returns The copy, with the same weekdays, order and rhythm
 */
export const copySplit = (split: TrainingSplit, name: string): TrainingSplit => {
    const copies = new Map(split.days.map(day => [day.id, { ...day, ...copyDay(day, day.name) }]));
    const newId = (id: string): string => copies.get(id)?.id ?? id;
    return {
        ...split,
        id: createTrainingId(),
        name,
        createdAt: new Date().toISOString(),
        days: [...copies.values()],
        ...(split.rhythmFrom ? { rhythmFrom: { ...split.rhythmFrom, dayId: newId(split.rhythmFrom.dayId) } } : {}),
        ...(split.unitOrder ? { unitOrder: Object.fromEntries(Object.entries(split.unitOrder).map(([weekday, ids]) => [weekday, ids?.map(newId)])) } : {}),
    };
};

// The trainings of some days in a row: the first of each day leads it and has its rest days, the others follow it.
const daysOf = (groups: readonly (readonly TrainingDay[])[], restOf: ReadonlyMap<string, number>): TrainingDay[] =>
    groups.flatMap(group => {
        const rest = Math.max(0, ...group.map(day => restOf.get(day.id) ?? 0));
        return group.map(({ sameDay: _sameDay, restAfter: _restAfter, ...day }, index): TrainingDay =>
            (index > 0 ? { ...day, sameDay: true } : { ...day, ...(rest > 0 ? { restAfter: rest } : {}) }));
    });

// The rest days of each group, noted at one of its trainings that stays in it.
const restDays = (groups: readonly Group[], leaving?: string): Map<string, number> =>
    new Map(groups.map(group => [(group.find(day => day.id !== leaving) ?? group[0]).id, group[0].restAfter ?? 0]));

/**
 * The plan without a training. In a rhythm the next one of the same day takes over its lead and its rest days.
 * @param split - The plan
 * @param dayId - The training
 * @returns A new plan
 */
export const withoutDay = (split: TrainingSplit, dayId: string): TrainingSplit => {
    const groups = rhythmGroups(split.days);
    const left = groups.map(group => group.filter(day => day.id !== dayId)).filter(group => group.length > 0);
    const unitOrder = split.unitOrder && Object.fromEntries(Object.entries(split.unitOrder).map(([weekday, ids]) => [weekday, ids?.filter(id => id !== dayId)]));
    return { ...split, days: daysOf(left, restDays(groups, dayId)), ...(unitOrder ? { unitOrder } : {}) };
};

/**
 * A rhythm with a training moved to another place. Dropped between two trainings of one day it joins that day, unless
 * the day is full; among those of its own day it stays with them; anywhere else it gets a day of its own. A training
 * alone on its day takes its rest days along, else they stay with the others.
 * @param split - The plan
 * @param from - The training's place among all, from 0
 * @param to - Its new place
 * @returns A new plan, or the same one when nothing moves
 */
export const withDayMoved = (split: TrainingSplit, from: number, to: number): TrainingSplit => {
    const moved = split.days[from];
    if (!moved || from === to || to < 0 || to >= split.days.length) return split;
    const groups = rhythmGroups(split.days);
    const others = groups.map(group => group.filter(day => day.id !== moved.id));
    const ownIndex = groups.findIndex(group => group.some(day => day.id === moved.id));
    const target: TrainingDay[][] = [];
    let place = 0;
    let isPlaced = false;
    others.forEach((group, index) => {
        const inside = to - place;
        const isOwn = index === ownIndex && group.length > 0;
        const joins = isOwn ? inside >= 0 && inside <= group.length : inside > 0 && inside < group.length && group.length < MAX_UNITS_PER_DAY;
        if (!isPlaced && joins) {
            target.push([...group.slice(0, inside), moved, ...group.slice(inside)]);
            isPlaced = true;
        } else {
            // Before this day, or before its end when it is full.
            if (!isPlaced && inside < group.length && inside <= 0) {
                target.push([moved]);
                isPlaced = true;
            }
            target.push(group);
        }
        place += group.length;
    });
    if (!isPlaced) target.push([moved]);
    return { ...split, days: daysOf(target.filter(group => group.length > 0), restDays(groups, moved.id)) };
};

/**
 * A rhythm with a training put onto the day of another, as the last of it, or taken off that day onto the next one, a day of its own.
 * @param split - The plan
 * @param leadId - The first training of the day
 * @param dayId - The training to put there or take away; one that is not in the plan yet cannot be
 * @param isIn - True to put it there
 * @returns A new plan; the same one when the day is full or would be left without a training
 */
export const withDayShared = (split: TrainingSplit, leadId: string, dayId: string, isIn: boolean): TrainingSplit => {
    const groups = rhythmGroups(split.days);
    const group = groups.find(([lead]) => lead.id === leadId);
    const moved = split.days.find(day => day.id === dayId);
    if (!group || !moved || group.some(day => day.id === dayId) === isIn) return split;
    if (isIn ? group.length >= MAX_UNITS_PER_DAY : group.length === 1) return split;
    const target = groups.flatMap((units): TrainingDay[][] => {
        const left = units.filter(day => day.id !== dayId);
        if (units !== group) return [left];
        return isIn ? [[...left, moved]] : [left, [moved]];
    });
    return { ...split, days: daysOf(target.filter(units => units.length > 0), restDays(groups, dayId)) };
};

/**
 * A rhythm with a new training on the day of another, as the last of it.
 * @param split - The plan
 * @param leadId - The first training of the day
 * @param day - The new training
 * @returns A new plan; with the training on a day of its own when that day is full
 */
export const withDayAdded = (split: TrainingSplit, leadId: string, day: TrainingDay): TrainingSplit =>
    withDayShared(withDay(split, day), leadId, day.id, true);

/**
 * A rhythm with more or fewer rest days after a day.
 * @param split - The plan
 * @param leadId - The first training of the day
 * @param by - How many more, negative for fewer
 * @returns A new plan, within none and {@link MAX_REST_DAYS}
 */
export const withRestDays = (split: TrainingSplit, leadId: string, by: number): TrainingSplit => ({
    ...split,
    days: split.days.map(day => (day.id === leadId ? { ...day, restAfter: Math.min(MAX_REST_DAYS, Math.max(0, (day.restAfter ?? 0) + by)) } : day)),
});
