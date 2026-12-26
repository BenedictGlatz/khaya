import { HOLD_REST_SECONDS, ROUND_REST_SECONDS, isHold, isTimed } from './sports';
import { BODY_PARTS, MUSCLES_OF_PART } from './muscleGroups';
import { EXERCISE_LIBRARY } from './exerciseLibrary';
import type { LibraryExerciseId } from './exerciseLibrary';
import type { MuscleShares, PlannedExercise } from './types';

/** The rest between sets that can be set, in seconds. */
export const REST_LIMITS = { min: 30, max: 600, step: 30 } as const;

/** The same after a hold, where seconds count. */
export const HOLD_REST_LIMITS = { min: 0, max: 120, step: 5 } as const;

// Senna et al. 2016 (https://pubmed.ncbi.nlm.nih.gov/26907842/): with near-maximal weights 3 to 5 minutes
// kept the reps up at the bench press, 2 were enough at the machine fly. For muscle growth more than 90
// seconds made no clear difference (Singer et al. 2024, https://pubmed.ncbi.nlm.nih.gov/39205815/), so it is
// the lower end of the 3 to 5.
const MULTI_JOINT_REST = 180;
const SINGLE_JOINT_REST = 120;

// The library's exercises that move more than one joint. The shares alone do not tell: a fly also trains the shoulder.
const MULTI_JOINT: ReadonlySet<string> = new Set<LibraryExerciseId>([
    'bbBenchpress1ct', 'dbInclineBenchpress', 'bbBenchpressTouchGo', 'pushups', 'dipsMachine', 'benchpressMachine', 'chestPressMachine',
    'dumbbellRow', 'cableRowsWide', 'rowMachine', 'rowMachine1Arm', 'tBarRows', 'pullUpWide', 'cablePulldownsClose', 'cablePulldownsWide',
    'pulldownMachine', 'pulldownMachine1Arm', 'cableRowsClose', 'deadlift', 'overheadpressMachine', 'bbOverheadpress',
    'squat', 'pausedSquat', 'squatSlow', 'sissySquatMultipress', 'legpress', 'romanianDeadlift', 'hipThrust',
]);
// A stretch tires no muscle, by reps as little as by time.
const STRETCHES: ReadonlySet<string> = new Set(EXERCISE_LIBRARY.filter(exercise => 'sport' in exercise && exercise.sport === 'stretching').map(({ id }) => id));
const LARGE_SHARE = 0.5;

/**
 * The rest between two sets that studies suggest for an exercise: longer when several joints and so more muscles work, short for a stretch.
 * @param exerciseId - The exercise
 * @param muscles - Its shares, by which one of the user's own is judged
 * @returns Seconds
 */
export const suggestedRest = (exerciseId: string, muscles: MuscleShares): number => {
    if (STRETCHES.has(exerciseId)) return HOLD_REST_SECONDS;
    const isOwn = exerciseId.startsWith('own-');
    const trainedParts = BODY_PARTS.filter(part => MUSCLES_OF_PART[part].some(muscle => (muscles[muscle] ?? 0) >= LARGE_SHARE));
    return MULTI_JOINT.has(exerciseId) || (isOwn && trainedParts.length > 1) ? MULTI_JOINT_REST : SINGLE_JOINT_REST;
};

type RestedEntry = Pick<PlannedExercise, 'exerciseId'> & Partial<Pick<PlannedExercise, 'restSeconds' | 'seconds' | 'sets' | 'by'>>;

/**
 * The rest suggested for a planned exercise: a minute between rounds, ten seconds after a hold, none after a session in one go, else see {@link suggestedRest}.
 * @param entry - The planned exercise
 * @param muscles - The exercise's shares
 * @returns Seconds
 */
export const suggestedRestOf = (entry: RestedEntry, muscles: MuscleShares): number => {
    if (!isTimed(entry)) return suggestedRest(entry.exerciseId, muscles);
    if (isHold(entry)) return HOLD_REST_SECONDS;
    return entry.sets === 1 ? 0 : ROUND_REST_SECONDS;
};

/**
 * The rest of a planned exercise: the user's own, or the suggested one.
 * @param entry - The planned exercise
 * @param muscles - The exercise's shares
 * @returns Seconds
 */
export const restOf = (entry: RestedEntry, muscles: MuscleShares): number => entry.restSeconds ?? suggestedRestOf(entry, muscles);

/**
 * Seconds as minutes and seconds.
 * @param seconds - The seconds, 0 or more
 * @returns E.g. '2:05'
 */
export const formatRest = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
