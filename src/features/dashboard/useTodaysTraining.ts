import { useCallback, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { loadActiveSplitId, loadTrainingSplits, loadWorkouts } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { activeSplitOf, countSets, openWorkoutOf, todaysTraining } from '@core/training';
import type { TodaysTraining } from '@core/training';
import { useTranslations } from '@i18n/useTranslations';
import type { TabScreenProps } from '@navigation/types';
import { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import strings from './TrainingCard/TrainingCard.i18n';

/** What the training card and tile say and do. */
export interface TodaysTrainingView {
    /** The training's name, or that it is a rest day. */
    value: string;
    /** The line under it: its sets, the next training, or what is missing. */
    note: string;
    isDone: boolean;
    /** What the button of the full card says; null when there is nothing to do today. */
    action: string | null;
    /** Opens today's training, the workout under way, or else the plan. */
    open: () => void;
}

/**
 * Today's training by the plan in use, for Start (#481).
 * @param today - Today, as 'YYYY-MM-DD'
 * @returns The texts, and what a tap does; null until loaded
 */
export const useTodaysTraining = (today: ISODate): TodaysTrainingView | null => {
    const { t } = useTranslations(strings);
    const navigation = useNavigation<TabScreenProps<'Dashboard'>['navigation']>();
    const [training, setTraining] = useState<TodaysTraining | null>(null);

    const reload = useCallback(async (): Promise<void> => {
        const [splits, activeId, workouts] = await Promise.all([loadTrainingSplits(), loadActiveSplitId(), loadWorkouts()]);
        setTraining(todaysTraining(activeSplitOf(splits, activeId), workouts, openWorkoutOf(workouts, new Date()), today));
    }, [today]);
    useLoadWhenShown(useCallback(() => { void reload(); }, [reload]));

    if (!training) return null;
    const openPlan = (): void => navigation.navigate('Training');
    switch (training.kind) {
        case 'none':
            return { value: t('nothing'), note: t('noPlan'), isDone: false, action: t('setUp'), open: openPlan };
        case 'unassigned':
            return { value: t('nothing'), note: t('noWeekdays'), isDone: false, action: t('setUp'), open: openPlan };
        case 'rest': {
            const weekday = WEEKDAYS_FROM_MONDAY.find(day => day.value === training.nextWeekday)?.key ?? 'mon';
            return { value: t('restDay'), note: t('next', { weekday: t(`common:weekday_${weekday}`), name: training.next.name }), isDone: false, action: null, open: openPlan };
        }
        case 'planned':
            return {
                value: training.day.name, note: t('sets', { count: countSets(training.day.exercises).sets }), isDone: false, action: t('open'),
                open: () => navigation.navigate('Training', { dayId: training.day.id }),
            };
        case 'underWay':
            return { value: training.name, note: t('underWay'), isDone: false, action: t('continue'), open: () => navigation.navigate('Workout') };
        case 'done':
            return { value: training.name, note: t('done'), isDone: true, action: null, open: openPlan };
    }
};
