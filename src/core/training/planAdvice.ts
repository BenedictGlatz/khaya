// How well a plan covers the body, and what would close its gaps: exercises that help most of them at once, and fewer sets where a
// muscle may get too many (ADR 0070).
import { aimsOf, setsBeyond, statusOfSets } from './bestSets';
import type { MuscleFocuses, SetAims, SetsStatus, TrainingLevel } from './bestSets';
import type { Exercise } from './exerciseCatalogue';
import { EXERCISE_LIBRARY } from './exerciseLibrary';
import { MUSCLES_OF_PART } from './muscleGroups';
import type { BodyPart } from './muscleGroups';
import { timesPerWeek } from './schedule';
import { DEFAULT_SPORT, isTimed } from './sports';
import type { MuscleShares, PlannedExercise, TrainingDay, TrainingSplit } from './types';
import { weeklySets } from './weeklySets';
import type { PartSets } from './weeklySets';

/** How a plan covers a body part that has a best range. */
export interface PartCover {
    count: PartSets;
    aims: SetAims;
    status: SetsStatus;
}

/** What the covering is measured by: how long the user has trained, and their weak and strong points. */
export interface CoverGoals {
    level: TrainingLevel | null;
    focuses: MuscleFocuses;
}

/**
 * How well a plan covers the body in a week; optional parts are left out, as nothing is asked of them.
 * @param split - The plan
 * @param musclesOf - The muscle shares of an exercise, by its id
 * @param goals - See {@link CoverGoals}
 * @returns Every part with a best range, in the usual order
 */
export const planCover = (split: Pick<TrainingSplit, 'days' | 'rhythm'>, musclesOf: (exerciseId: string) => MuscleShares, { level, focuses }: CoverGoals): PartCover[] =>
    weeklySets(split, musclesOf).flatMap(count => {
        const aims = aimsOf(count.part, level, focuses[count.part]);
        return aims ? [{ count, aims, status: statusOfSets(count, aims) }] : [];
    });

// The order in which the parts need attention.
const URGENCY: Readonly<Record<SetsStatus, number>> = { high: 0, low: 1, untrained: 1, trained: 2, best: 3 };

/**
 * The parts with the most to do first: too many sets, too few, not yet the best, and those that are fine.
 * @param cover - From {@link planCover}
 * @returns The same parts, sorted; the furthest beyond its range first, and of the others the one with the fewest sets
 */
export const byUrgency = (cover: readonly PartCover[]): PartCover[] => {
    const totalOf = ({ count }: PartCover): number => count.sets + count.drops;
    const beyond = ({ count, aims }: PartCover): number => setsBeyond(count, aims.best);
    return [...cover].sort((a, b) => URGENCY[a.status] - URGENCY[b.status] || beyond(b) - beyond(a) || totalOf(a) - totalOf(b));
};

/** An exercise to add to a training. */
export interface AddAdvice {
    kind: 'add';
    exercise: Exercise;
    sets: number;
    dayId: string;
    /** The body parts it helps, the most helped first. */
    parts: BodyPart[];
}

/** Fewer sets of a planned exercise, or none of it. */
export interface LessAdvice {
    kind: 'less';
    exercise: Exercise;
    /** The planned exercise as it was, and its place in the training, to put it back. */
    entry: PlannedExercise;
    place: number;
    /** The sets it should have; 0 to leave it out. */
    to: number;
    dayId: string;
    /** The body part that gets too many. */
    parts: BodyPart[];
}

/** One piece of advice. */
export type PlanAdvice = AddAdvice | LessAdvice;

const MAX_ADDED = 4;
const MAX_LESS = 3;
const SETS_TO_ADD = [2, 3, 4] as const;
// Another set has to help by more than this, or the exercise stays shorter.
const COST_OF_SET = 0.6;
// How much more another exercise has to help than one listed before it in the library, where variants follow the usual one.
const MUCH_BETTER = 1.12;
// A part below its minimum counts for more than one that is only not at its best yet.
const LOW_WEIGHT = 2;
// Less than this is not named as a reason for an exercise.
const LEAST_HELP = 0.5;
const FEWEST_SETS = 2;
// What an exercise is done for: a squat belongs to the legs, though it works the back too.
const MAIN_SHARE = 0.6;

interface Tally {
    total: number;
    aims: SetAims;
}

const shareOf = (muscles: MuscleShares, part: BodyPart): number => Math.max(...MUSCLES_OF_PART[part].map(muscle => muscles[muscle] ?? 0));
const LIBRARY_ORDER = new Map<string, number>(EXERCISE_LIBRARY.map(({ id }, index) => [id, index]));

/**
 * What would bring a plan closer to the best range everywhere. Each piece of advice counts on the ones before it.
 * @param split - The plan
 * @param catalogue - All exercises
 * @param goals - See {@link CoverGoals}
 * @returns The advice in the order to show it; empty when nothing would help, or the plan has no trainings
 */
export const planAdvice = (split: Pick<TrainingSplit, 'days' | 'rhythm'>, catalogue: readonly Exercise[], goals: CoverGoals): PlanAdvice[] => {
    const byId = new Map(catalogue.map(exercise => [exercise.id, exercise]));
    const musclesOf = (id: string): MuscleShares => byId.get(id)?.muscles ?? {};
    const tallies = new Map<BodyPart, Tally>(planCover(split, musclesOf, goals).map(({ count, aims }) => [count.part, { total: count.sets + count.drops, aims }]));
    const planned = new Set(split.days.flatMap(day => day.exercises.map(entry => entry.exerciseId)));
    const strengthOf = (day: TrainingDay): PlannedExercise[] => day.exercises.filter(entry => !isTimed(entry) && Object.keys(musclesOf(entry.exerciseId)).length > 0);

    // The training that works the same muscles already; without one, the shortest with strength exercises, or an empty one.
    const dayFor = (muscles: MuscleShares): TrainingDay | undefined => {
        const mainParts = [...tallies.keys()].filter(part => shareOf(muscles, part) >= MAIN_SHARE);
        const likeness = (day: TrainingDay): number => strengthOf(day).reduce((sum, entry) => {
            const others = musclesOf(entry.exerciseId);
            return sum + entry.sets * mainParts.reduce((shared, part) => shared + shareOf(others, part), 0);
        }, 0);
        const usable = split.days.filter(day => strengthOf(day).length > 0 || day.exercises.length === 0);
        const alike = usable.map(day => ({ day, likeness: likeness(day) })).sort((a, b) => b.likeness - a.likeness)[0];
        if (alike && alike.likeness > 0) return alike.day;
        return [...usable].sort((a, b) => a.exercises.length - b.exercises.length)[0];
    };
    const helpOf = (part: BodyPart, more: number): number => {
        const tally = tallies.get(part);
        if (!tally) return 0;
        const { total, aims } = tally;
        const missing = Math.max(0, aims.best.min - total);
        const isLow = total < aims.minimum;
        // What goes beyond the range is as bad as what is missing.
        const over = Math.max(0, total + more - aims.best.max) - Math.max(0, total - aims.best.max);
        return Math.min(missing, more) * (isLow ? LOW_WEIGHT : 1) - over;
    };
    const count = (muscles: MuscleShares, more: number): void => tallies.forEach((tally, part) => { tally.total += shareOf(muscles, part) * more; });

    const nextToAdd = (candidates: readonly Exercise[]): (AddAdvice & { times: number }) | null => {
        let best: { value: number; advice: AddAdvice & { times: number } } | null = null;
        for (const exercise of candidates) {
            const day = dayFor(exercise.muscles);
            if (!day) return null;
            const times = timesPerWeek(split, day);
            for (const sets of SETS_TO_ADD) {
                const help = [...tallies.keys()].map(part => ({ part, by: helpOf(part, shareOf(exercise.muscles, part) * sets * times) }));
                const value = help.reduce((sum, { by }) => sum + by, 0) - COST_OF_SET * sets;
                // Of the same exercise the number of sets that helps most.
                if (value <= (best?.value ?? 0) * (best?.advice.exercise.id === exercise.id ? 1 : MUCH_BETTER)) continue;
                const parts = help.filter(({ by }) => by >= LEAST_HELP).sort((a, b) => b.by - a.by).map(({ part }) => part);
                if (parts.length > 0) best = { value, advice: { kind: 'add', exercise, sets, dayId: day.id, parts, times } };
            }
        }
        return best?.advice ?? null;
    };

    // The library lists the usual exercises before their variants; the user's own come after them.
    const placeOf = ({ id }: Exercise): number => LIBRARY_ORDER.get(id) ?? LIBRARY_ORDER.size;
    let candidates = catalogue
        .filter(({ id, sport, measure, group }) => sport === DEFAULT_SPORT && measure === 'sets' && group !== 'other' && !planned.has(id))
        .sort((a, b) => placeOf(a) - placeOf(b));
    const added: AddAdvice[] = [];
    while (added.length < MAX_ADDED) {
        const next = nextToAdd(candidates);
        if (!next) break;
        const { times, ...advice } = next;
        added.push(advice);
        candidates = candidates.filter(({ id }) => id !== advice.exercise.id);
        count(advice.exercise.muscles, advice.sets * times);
    }

    const less: LessAdvice[] = [];
    const tooMuch = [...tallies.entries()].filter(([, { total, aims }]) => total > aims.best.max).sort(([, a], [, b]) => (b.total - b.aims.best.max) - (a.total - a.aims.best.max));
    for (const [part] of tooMuch.slice(0, MAX_LESS)) {
        const tally = tallies.get(part);
        if (!tally) continue;
        let best: { value: number; times: number; advice: LessAdvice } | null = null;
        for (const day of split.days) {
            const times = timesPerWeek(split, day);
            for (const [place, entry] of day.exercises.entries()) {
                if (!strengthOf(day).includes(entry)) continue;
                const exercise = byId.get(entry.exerciseId);
                const share = shareOf(musclesOf(entry.exerciseId), part);
                const isEnoughWithout = tally.total - share * entry.sets * times >= tally.aims.best.max;
                // Left out when there is enough without it, else by half at most, so that it is still worth doing.
                const to = isEnoughWithout ? 0 : Math.max(FEWEST_SETS, Math.ceil(entry.sets / 2), entry.sets - Math.ceil((tally.total - tally.aims.best.max) / (share * times)));
                if (!exercise || share === 0 || to >= entry.sets || less.some(other => other.entry.id === entry.id)) continue;
                const fewer = (entry.sets - to) * times;
                // What the other parts would miss then counts against it.
                const harm = [...tallies.entries()].reduce((sum, [other, { total, aims }]) => {
                    const left = total - shareOf(exercise.muscles, other) * fewer;
                    return sum + (Math.max(0, aims.best.min - left) - Math.max(0, aims.best.min - total));
                }, 0);
                const value = share * fewer - 2 * harm;
                if (value > (best?.value ?? 0)) best = { value, times, advice: { kind: 'less', exercise, entry, place, to, dayId: day.id, parts: [part] } };
            }
        }
        if (!best) continue;
        less.push(best.advice);
        count(best.advice.exercise.muscles, (best.advice.to - best.advice.entry.sets) * best.times);
    }
    // What helps most first, but what is too much not at the very end.
    return [...added.slice(0, 2), ...less, ...added.slice(2)];
};

/**
 * What a piece of advice is about, the same for the same advice.
 * @param advice - The advice
 * @returns A key
 */
export const adviceKey = (advice: PlanAdvice): string => (advice.kind === 'add' ? `add-${advice.exercise.id}` : `less-${advice.entry.id}`);

/**
 * Whether the plan follows a piece of advice.
 * @param advice - The advice
 * @param split - The plan as it is now
 * @returns True once the exercise is in the training, or has fewer sets or none
 */
export const isFollowed = (advice: PlanAdvice, split: Pick<TrainingSplit, 'days'>): boolean => {
    const exercises = split.days.find(({ id }) => id === advice.dayId)?.exercises ?? [];
    if (advice.kind === 'add') return exercises.some(({ exerciseId }) => exerciseId === advice.exercise.id);
    return (exercises.find(({ id }) => id === advice.entry.id)?.sets ?? 0) < advice.entry.sets;
};

/**
 * A training with fewer sets of an exercise, as advised, or with them again.
 * @param exercises - The training's exercises
 * @param advice - The advice
 * @param isFollowing - True to follow it, false to take it back
 * @returns The new exercises
 */
export const withLess = (exercises: readonly PlannedExercise[], { entry, place, to }: LessAdvice, isFollowing: boolean): PlannedExercise[] => {
    if (isFollowing && to === 0) return exercises.filter(({ id }) => id !== entry.id);
    if (!isFollowing && !exercises.some(({ id }) => id === entry.id)) return [...exercises.slice(0, place), entry, ...exercises.slice(place)];
    return exercises.map(other => (other.id === entry.id ? { ...other, sets: isFollowing ? to : entry.sets } : other));
};

/**
 * The advice to show after the plan changed: nothing moves from under the finger. What was followed stays, to take it back, what no
 * longer helps goes, and new advice comes at the end.
 * @param shown - What is shown
 * @param fresh - The advice for the plan as it is now
 * @param split - The plan as it is now
 * @param cover - How well it covers the body, see {@link planCover}
 * @returns What to show now
 */
export const keptAdvice = (shown: readonly PlanAdvice[], fresh: readonly PlanAdvice[], split: Pick<TrainingSplit, 'days'>, cover: readonly PartCover[]): PlanAdvice[] => {
    const statusOf = new Map(cover.map(({ count: { part }, status }) => [part, status]));
    const isNeeded = ({ kind, parts }: PlanAdvice): boolean => parts.some(part => {
        const status = statusOf.get(part);
        return kind === 'less' ? status === 'high' : status === 'low' || status === 'trained';
    });
    const kept = shown.filter(advice => split.days.some(({ id }) => id === advice.dayId) && (isFollowed(advice, split) || isNeeded(advice)));
    const keys = new Set(kept.map(adviceKey));
    const room = Math.max(0, MAX_ADDED + MAX_LESS - kept.length);
    return [...kept, ...fresh.filter(advice => !keys.has(adviceKey(advice))).slice(0, room)];
};
