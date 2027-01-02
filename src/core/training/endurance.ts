// The endurance in a plan: its minutes against what is recommended, and how much it demands each muscle (ADR 0073).
import { isEndurance } from './enduranceKinds';
import type { Exercise } from './exerciseCatalogue';
import { BODY_PARTS, MUSCLES_OF_PART } from './muscleGroups';
import type { BodyPart } from './muscleGroups';
import { plannedTimes } from './rounds';
import { timesPerWeek } from './schedule';
import { countSets, weeklySets } from './weeklySets';
import type { SetCount } from './weeklySets';
import { MUSCLES } from './types';
import type { Demand, Effort, Muscle, PlannedExercise, TrainingDay, TrainingSplit } from './types';

const SECONDS_PER_MINUTE = 60;

/** Minutes of moderate endurance a week the WHO recommends adults as a minimum (2020); a vigorous minute stands for two. */
export const RECOMMENDED_MINUTES = 150;

// For the recommendation: 150 moderate or 75 vigorous minutes (WHO 2020). That easy ones count like moderate ones is an assumption:
// what is logged as a sport takes at least a moderate amount of energy, as a brisk walk does.
// The breaks between rounds count once, as easy ones do: the pulse stays up in them, but no study was found that weighs them (ADR 0090).
const MODERATE_MINUTES: Readonly<Record<Effort, number>> = { easy: 1, medium: 1, hard: 2 };

// How much a muscle has to do. All of this is an assumption, drawn from no study: rough steps, which is why the app only ever says light,
// medium or high and never shows these numbers.
const LOAD_OF_EFFORT: Readonly<Record<Effort, number>> = { easy: 0.5, medium: 1, hard: 2 };
const LOAD_OF_DEMAND: Readonly<Record<Demand, number>> = { some: 0.5, strong: 1 };
const LOAD_OF_SET = 6;
const MEDIUM_LOAD = 30;
const HIGH_LOAD = 90;

/** How much a muscle has to do in a week, in rough steps. */
export const LOAD_LEVELS = ['high', 'medium', 'light'] as const;

/** One of them. */
export type LoadLevel = typeof LOAD_LEVELS[number];

type Plan = Pick<TrainingSplit, 'days' | 'rhythm'>;
type Exercises = ReadonlyMap<string, Exercise>;

/** A planned exercise that counts as endurance, with its minutes in a week: those at work and those of the breaks. */
interface EnduranceEntry {
    exercise: Exercise;
    minutes: number;
    breaks: number;
}

const inMinutes = (entry: PlannedExercise, times: number): Pick<EnduranceEntry, 'minutes' | 'breaks'> => {
    const { work, breaks } = plannedTimes(entry);
    return { minutes: (work * times) / SECONDS_PER_MINUTE, breaks: (breaks * times) / SECONDS_PER_MINUTE };
};

const entriesOf = (day: Pick<TrainingDay, 'exercises'>, exercises: Exercises, times: number): EnduranceEntry[] =>
    day.exercises.flatMap(entry => {
        const exercise = exercises.get(entry.exerciseId);
        return exercise && isEndurance(exercise) ? [{ exercise, ...inMinutes(entry, times) }] : [];
    });

const entriesOfWeek = (split: Plan, exercises: Exercises): EnduranceEntry[] =>
    split.days.flatMap(day => entriesOf(day, exercises, timesPerWeek(split, day)));

const loadOf = ({ exercise, minutes }: EnduranceEntry, muscle: Muscle): number => {
    const demand = exercise.demands[muscle];
    return demand ? minutes * LOAD_OF_EFFORT[exercise.effort] * LOAD_OF_DEMAND[demand] : 0;
};

const levelOf = (load: number): LoadLevel | null => {
    if (load <= 0) return null;
    if (load >= HIGH_LOAD) return 'high';
    return load >= MEDIUM_LOAD ? 'medium' : 'light';
};

/** The endurance of a week. */
export interface EnduranceWeek {
    /** Whole minutes, the breaks between rounds included. */
    minutes: number;
    /** Its sports, the one with the most minutes first. */
    sports: string[];
    /** How much of the recommendation it makes, up to 1. */
    share: number;
    /** The minutes still missing for the recommendation, at the effort most of them have; 0 once it is met. */
    missing: number;
}

const summed = <Key>(entries: readonly { key: Key; minutes: number }[]): Map<Key, number> => {
    const sums = new Map<Key, number>();
    for (const { key, minutes } of entries) sums.set(key, (sums.get(key) ?? 0) + minutes);
    return new Map([...sums.entries()].sort((a, b) => b[1] - a[1]));
};

/**
 * The endurance planned for a week.
 * @param split - The plan
 * @param exercises - All exercises by id
 * @returns The week, or null for a plan without endurance
 */
export const enduranceWeek = (split: Plan, exercises: Exercises): EnduranceWeek | null => {
    const entries = entriesOfWeek(split, exercises).filter(({ minutes }) => minutes > 0);
    const [mainEffort] = summed(entries.map(({ exercise, minutes }) => ({ key: exercise.effort, minutes }))).keys();
    if (!mainEffort) return null;
    const counted = entries.reduce((sum, { exercise, minutes, breaks }) => sum + minutes * MODERATE_MINUTES[exercise.effort] + breaks * MODERATE_MINUTES.easy, 0);
    return {
        minutes: Math.round(entries.reduce((sum, { minutes, breaks }) => sum + minutes + breaks, 0)),
        sports: [...summed(entries.map(({ exercise, minutes, breaks }) => ({ key: exercise.sport, minutes: minutes + breaks }))).keys()],
        share: Math.min(1, counted / RECOMMENDED_MINUTES),
        missing: Math.ceil(Math.max(0, RECOMMENDED_MINUTES - counted) / MODERATE_MINUTES[mainEffort]),
    };
};

/** How much the endurance of a week demands a body part. */
export interface PartLoad {
    part: BodyPart;
    /** Its muscle with the most to do. */
    muscle: Muscle;
    level: LoadLevel;
}

/**
 * How much the endurance of a week demands each body part: as much as its most demanded muscle, like the sets.
 * @param split - The plan
 * @param exercises - All exercises by id
 * @returns The parts it demands, the most demanded first
 */
export const enduranceLoads = (split: Plan, exercises: Exercises): PartLoad[] => {
    const entries = entriesOfWeek(split, exercises);
    return BODY_PARTS.flatMap(part => {
        const loads = MUSCLES_OF_PART[part].map(muscle => ({ muscle, load: entries.reduce((sum, entry) => sum + loadOf(entry, muscle), 0) }));
        const most = loads.sort((a, b) => b.load - a.load)[0];
        const level = most ? levelOf(most.load) : null;
        return most && level ? [{ part, muscle: most.muscle, level, load: most.load }] : [];
    }).sort((a, b) => b.load - a.load).map(({ part, muscle, level }) => ({ part, muscle, level }));
};

/** What a plan is for, which decides what its figure shows. */
export type PlanFocus = 'strength' | 'endurance' | 'both';

/**
 * What a plan is for.
 * @param split - The plan
 * @param exercises - All exercises by id
 * @returns Endurance only when no muscle gets a set; strength also for a plan with nothing in it yet
 */
export const planFocus = (split: Plan, exercises: Exercises): PlanFocus => {
    if (!enduranceWeek(split, exercises)) return 'strength';
    const hasSets = weeklySets(split, id => exercises.get(id)?.muscles ?? {}).some(({ sets, drops }) => sets + drops > 0);
    return hasSets ? 'both' : 'endurance';
};

/** The endurance of one sport at one effort that demands a muscle. */
export interface EnduranceSource {
    sport: string;
    effort: Effort;
    /** The names of its exercises, each once. */
    names: string[];
    /** Whole minutes a week, the breaks between rounds included. */
    minutes: number;
}

/**
 * The endurance that demands a muscle, by sport and effort.
 * @param split - The plan
 * @param muscle - The muscle
 * @param exercises - All exercises by id
 * @returns The sources, the one with the most minutes first
 */
export const enduranceSources = (split: Plan, muscle: Muscle, exercises: Exercises): EnduranceSource[] => {
    const sources = new Map<string, EnduranceSource>();
    for (const { exercise, minutes, breaks } of entriesOfWeek(split, exercises)) {
        if (!exercise.demands[muscle] || minutes <= 0) continue;
        const { sport, effort, name } = exercise;
        const key = `${effort} ${sport}`;
        const before = sources.get(key) ?? { sport, effort, names: [], minutes: 0 };
        sources.set(key, { ...before, names: before.names.includes(name) ? before.names : [...before.names, name], minutes: before.minutes + minutes + breaks });
    }
    return [...sources.values()].sort((a, b) => b.minutes - a.minutes).map(source => ({ ...source, minutes: Math.round(source.minutes) }));
};

/**
 * How much a muscle has to do in a week altogether, by sets and by endurance.
 * @param split - The plan
 * @param muscle - The muscle
 * @param exercises - All exercises by id
 * @returns The step, or null for a muscle with nothing to do
 */
export const totalLoad = (split: Plan, muscle: Muscle, exercises: Exercises): LoadLevel | null => {
    const sets = weeklySets(split, id => exercises.get(id)?.muscles ?? {}).flatMap(part => part.muscles).find(count => count.muscle === muscle);
    const endurance = entriesOfWeek(split, exercises).reduce((sum, entry) => sum + loadOf(entry, muscle), 0);
    return levelOf(endurance + totalOf(sets) * LOAD_OF_SET);
};

const totalOf = (count: SetCount | undefined): number => (count ? count.sets + count.drops : 0);

/** What one training asks of each muscle. */
export interface DayLoad {
    endurance: number;
    all: number;
}

/**
 * What one training asks of each muscle, for comparing trainings; not to be shown.
 * @param day - The training
 * @param exercises - All exercises by id
 * @returns The muscles with something to do
 */
export const loadsOfDay = (day: Pick<TrainingDay, 'exercises'>, exercises: Exercises): Map<Muscle, DayLoad> => {
    const entries = entriesOf(day, exercises, 1);
    const loads = new Map<Muscle, DayLoad>();
    for (const muscle of MUSCLES) {
        const endurance = entries.reduce((sum, entry) => sum + loadOf(entry, muscle), 0);
        const sets = day.exercises.reduce((sum, entry) => sum + totalOf(countSets([entry])) * (exercises.get(entry.exerciseId)?.muscles[muscle] ?? 0), 0);
        if (endurance + sets > 0) loads.set(muscle, { endurance, all: endurance + sets * LOAD_OF_SET });
    }
    return loads;
};
