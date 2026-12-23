import { useMemo } from 'react';
import { useTranslations } from '@i18n/useTranslations';
import { isLegMuscle } from '@core/training';
import type { BodyPart, Muscle, MuscleGroup, SetCount } from '@core/training';
import strings from './training.i18n';

/** How the training pages name muscles and write sets. */
export interface TrainingWords {
    muscle: (muscle: Muscle) => string;
    group: (group: MuscleGroup | 'other') => string;
    /** A group, or a leg muscle. */
    part: (part: BodyPart) => string;
    days: (count: number) => string;
    /** "22 sets + 4 drop sets"; without drop sets only the sets. */
    sets: (count: SetCount) => string;
    /** The same in short for a row: "12.5 + 2". */
    shortSets: (count: SetCount) => string;
}

/**
 * The words the training pages share, in the language of the app.
 * @returns The words
 */
export const useTrainingWords = (): TrainingWords => {
    const { t, language } = useTranslations(strings);
    return useMemo(() => {
        const number = (value: number): string => value.toLocaleString(language, { maximumFractionDigits: 1 });
        return {
            muscle: muscle => t(`muscle_${muscle}`),
            group: group => t(`group_${group}`),
            part: part => t(isLegMuscle(part) ? `muscle_${part}` : `group_${part}`),
            days: count => t('days', { count }),
            sets: ({ sets, drops }) => (drops > 0 ? `${t('sets', { count: sets })} + ${t('drops', { count: drops })}` : t('sets', { count: sets })),
            shortSets: ({ sets, drops }) => (drops > 0 ? `${number(sets)} + ${number(drops)}` : number(sets)),
        };
    }, [t, language]);
};
