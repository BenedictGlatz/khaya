import { useMemo } from 'react';
import type { ProposalReason } from '@core/training';
import { useTranslations } from '@i18n/useTranslations';
import strings from './progression.i18n';

/** How the training pages write about a progression. */
export interface ProgressionWords {
    /** A weight or percentage: "77.5". */
    number: (value: number) => string;
    /** Why a workout proposes its weight and reps: "Week 3 of 6 · 80 % of 200 kg"; empty for a reason of a newer app. */
    reason: (reason: ProposalReason) => string;
}

/**
 * The words about progressions, in the language of the app.
 * @returns The words
 */
export const useProgressionWords = (): ProgressionWords => {
    const { t, language } = useTranslations(strings);
    return useMemo(() => {
        const number = (value: number): string => value.toLocaleString(language, { maximumFractionDigits: 2, useGrouping: false });
        return {
            number,
            reason: reason => {
                switch (reason.kind) {
                    case 'first': return t('first', { min: reason.min, max: reason.max });
                    case 'raise': return t('raise', { reps: reason.reps, step: number(reason.step) });
                    case 'reached': return t('reached', { reps: reason.reps });
                    case 'reps': return t('reps', { max: reason.max });
                    case 'lighter': return t('lighter');
                    case 'cycle': return t('cycle', { week: reason.week, weeks: reason.weeks, percent: number(reason.percent), max: number(reason.max) });
                    case 'deload': return t('deload', { percent: number(reason.percent), max: number(reason.max) });
                    default: return '';
                }
            },
        };
    }, [t, language]);
};
