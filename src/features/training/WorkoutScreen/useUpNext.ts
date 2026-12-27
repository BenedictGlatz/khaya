import { useTranslations } from '@i18n/useTranslations';
import type { LoggedExercise } from '@core/training';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WorkoutScreen.i18n';

/** What the rest says about what comes after it. */
export interface UpNext {
    title: string;
    detail: string;
    /** Another exercise than the one before the rest. */
    isOther: boolean;
}

/**
 * What comes after the rest: the next set of the exercise that is open, or that exercise as a whole when it is another one.
 * @param exercise - The open exercise, null when all are closed
 * @param afterId - The entry the rest follows
 * @returns Its name and its next set in words
 */
export const useUpNext = (exercise: LoggedExercise | null, afterId: string | undefined): UpNext => {
    const { t, language } = useTranslations(strings);
    const words = useTrainingWords();
    const index = exercise ? exercise.sets.findIndex(({ at }) => at === null) : -1;
    const set = exercise?.sets[index];
    if (!exercise || !set) return { title: '', detail: '', isOther: true };

    const { name, id, sets, measure } = exercise;
    // Both sides of a set are one.
    const number = set.side ? Math.floor(index / 2) + 1 : index + 1;
    const amount = words.loggedSets([set], measure);
    if (id !== afterId) {
        const open = sets.filter(({ at, drop, side }) => at === null && !drop && side !== 'right').length;
        const many = set.kg === null
            ? t('times', { sets: open, amount: measure ? amount : set.reps })
            : t('timesWith', { sets: open, reps: set.reps, kg: set.kg.toLocaleString(language, { maximumFractionDigits: 2 }) });
        return { title: name, detail: t('nextExercise', { amount: open > 1 ? many : amount }), isOther: true };
    }
    const key = set.drop ? 'nextDrop' : measure === 'rounds' ? 'nextRound' : 'nextSet';
    return { title: name, detail: t(key, { set: number, amount }), isOther: false };
};
