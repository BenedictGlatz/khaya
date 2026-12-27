// Which step of the introduction the plan's sheet is at. It goes by where the sheet is and what the plan has, so it can be left and
// taken up again anywhere (ADR 0071).
import type { TrainingSplit } from '@core/training';
import type { IntroTargetName } from './IntroTargets';

/** What it says at each step: how to train, a day or a training to make, exercises, muscles; `keys` is the hint for a plan from before. */
export type IntroSay = 'flow' | 'day' | 'create' | 'exercises' | 'muscles' | 'keys';

/** One step. */
export interface IntroStep {
    say: IntroSay;
    /** What it points at. */
    target: IntroTargetName;
    /** Its number, from 1; left out for the hint, which stands alone. */
    number?: number;
}

/** How many steps there are. */
export const INTRO_STEPS = 4;

/** Whether nobody has seen it, it has begun, or it is over. */
export type IntroState = 'new' | 'begun' | 'over';

/** Where the sheet is. */
interface SheetPlace {
    step: 'plan' | 'flow' | 'day' | 'exercises' | 'muscles';
    /** The plan as it is in the sheet. */
    split: TrainingSplit;
    /** The training that is open or comes first. */
    dayId?: string;
}

/**
 * Whether the steps are for someone: they start with a plan without any training and go on until they are over.
 * @param state - How far it is
 * @param split - The plan in use
 * @returns True for the steps, false for at most the hint
 */
export const isForSteps = (state: IntroState, split: TrainingSplit): boolean => state === 'begun' || (state === 'new' && split.days.length === 0);

/**
 * What to show at a place in the sheet.
 * @param state - How far the introduction is
 * @param place - Where the sheet is
 * @returns The step, or null for nothing there
 */
export const introStep = (state: IntroState, { step, split, dayId }: SheetPlace): IntroStep | null => {
    if (state === 'over') return null;
    if (!isForSteps(state, split)) return step === 'flow' && split.days.length > 0 ? { say: 'keys', target: 'day' } : null;
    const isFilled = split.days.some(({ exercises }) => exercises.length > 0);
    if (step === 'plan') return { say: 'flow', target: 'flow', number: 1 };
    if (step === 'flow' && split.days.length === 0) return split.rhythm ? { say: 'create', target: 'create', number: 2 } : { say: 'day', target: 'day', number: 2 };
    if (step === 'day' && !split.days.find(({ id }) => id === dayId)?.exercises.length) return { say: 'exercises', target: 'exercises', number: 3 };
    if ((step === 'day' || step === 'flow') && isFilled) return { say: 'muscles', target: 'muscles', number: 4 };
    return null;
};
