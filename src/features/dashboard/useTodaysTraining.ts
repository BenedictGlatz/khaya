import { useCallback, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { playSound } from '@core/sound';
import { deleteWorkout, loadActiveSplitId, loadStoredExercises, loadTrainingSplits, loadWorkouts } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { activeSplitOf, buildCatalogue, countSets, openWorkoutOf, plannedMinutes, todaysTraining } from '@core/training';
import type { TodaysTraining, TrainingDay } from '@core/training';
import exerciseNames from '@core/training/exerciseLibrary.i18n';
import { messageAlert } from '@core/utils/confirmAlert';
import { useTranslations } from '@i18n/useTranslations';
import type { TabScreenProps } from '@navigation/types';
import { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import { logTraining } from '@shared/logTraining';
import type { TodaysActivity } from '@shared/useGoalProfile';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import strings from './TrainingCard/TrainingCard.i18n';

/** A small button about today's training. */
export interface TrainingChange {
    key: 'done' | 'undo' | 'skip' | 'train' | 'rest';
    title: string;
    run: () => void;
}

/** What the training card and tile say and do. */
export interface TodaysTrainingView {
    /** The training's name, or that it is a rest day. */
    value: string;
    /** The line under it: its sets, the next training, or what is missing. */
    note: string;
    isDone: boolean;
    /** What the button of the full card says; null when there is nothing to open. */
    action: string | null;
    /** Opens today's training, the workout under way, or else the plan. */
    open: () => void;
    /** Logging it as done, leaving it out, training on a rest day, and taking each back (#500). */
    changes: TrainingChange[];
}

/** Props of the training card and tile. */
export interface TodaysTrainingProps {
    /** Today, as 'YYYY-MM-DD'. */
    today: ISODate;
    /** Today's activity, whose kind of day follows what is said here; null without a profile. */
    activity: TodaysActivity | null;
    /** Called when a training was logged or its log taken back, which can change the kind of day. */
    onLogged: () => void;
}

/**
 * Today's training by the plan in use, for Start (#481), and what the user says about it (#500).
 * @param props - What it goes by, see {@link TodaysTrainingProps}
 * @returns The texts, and what a tap does; null until loaded
 */
export const useTodaysTraining = ({ today, activity, onLogged }: TodaysTrainingProps): TodaysTrainingView | null => {
    const { t } = useTranslations(strings);
    const { t: nameOf, language } = useTranslations(exerciseNames);
    const navigation = useNavigation<TabScreenProps<'Dashboard'>['navigation']>();
    const [training, setTraining] = useState<TodaysTraining | null>(null);

    const reload = useCallback(async (): Promise<void> => {
        const [splits, activeId, workouts] = await Promise.all([loadTrainingSplits(), loadActiveSplitId(), loadWorkouts()]);
        setTraining(todaysTraining(activeSplitOf(splits, activeId), workouts, openWorkoutOf(workouts, new Date()), today));
    }, [today]);
    useLoadWhenShown(useCallback(() => { void reload(); }, [reload]));

    if (!training) return null;

    const change = async (saving: Promise<boolean>): Promise<boolean> => {
        const saved = await saving;
        if (!saved) messageAlert(t('common:error'), t('errorSave'), 'warning');
        await reload();
        onLogged();
        return saved;
    };
    const logAsDone = async (day: TrainingDay): Promise<void> => {
        const catalogue = buildCatalogue(await loadStoredExercises(), id => nameOf(id), language);
        if (await change(logTraining(day, new Map(catalogue.map(exercise => [exercise.id, exercise])), true))) playSound('done');
    };
    const openPlan = (): void => navigation.navigate('Training');
    const setType = (key: 'skip' | 'train' | 'rest', type: 'training' | 'rest' | null): TrainingChange[] =>
        (activity ? [{ key, title: t(key), run: () => activity.setType(type) }] : []);
    // A day without a training in the plan: with kinds of day in the profile it can be trained all the same.
    const unplanned = (view: Omit<TodaysTrainingView, 'changes' | 'isDone'>): TodaysTrainingView => {
        if (activity?.type === 'training') return { ...view, value: t('extraDay'), note: t('extraNote'), isDone: false, changes: setType('rest', 'rest') };
        return { ...view, isDone: false, changes: activity?.type ? setType('train', 'training') : [] };
    };

    switch (training.kind) {
        case 'none':
            return unplanned({ value: t('nothing'), note: t('noPlan'), action: t('setUp'), open: openPlan });
        case 'unassigned':
            return unplanned({ value: t('nothing'), note: t('noWeekdays'), action: t('setUp'), open: openPlan });
        case 'rest': {
            const weekday = WEEKDAYS_FROM_MONDAY.find(day => day.value === training.nextWeekday)?.key ?? 'mon';
            return unplanned({ value: t('restDay'), note: t('next', { weekday: t(`common:weekday_${weekday}`), name: training.next.name }), action: null, open: openPlan });
        }
        case 'planned': {
            const { day } = training;
            const { sets } = countSets(day.exercises);
            const minutes = plannedMinutes(day.exercises);
            // With several trainings a day: which one it is.
            const place = training.total > 1 ? [t('unit', { number: training.done + 1, total: training.total })] : [];
            const amounts = [...place, ...(sets > 0 || minutes === 0 ? [t('sets', { count: sets })] : []), ...(minutes > 0 ? [t('minutes', { minutes: minutes.toLocaleString(language) })] : [])];
            const open = (): void => navigation.navigate('Training', { dayId: day.id });
            if (activity?.chosenType === 'rest') {
                return { value: day.name, note: activity.type ? t('skippedAsRest') : t('skipped'), isDone: false, action: null, open, changes: setType('train', null) };
            }
            return {
                value: day.name, note: amounts.join(' · '), isDone: false, action: t('open'), open,
                changes: [
                    ...(day.exercises.length > 0 ? [{ key: 'done' as const, title: t('markDone'), run: () => { void logAsDone(day); } }] : []),
                    ...setType('skip', 'rest'),
                ],
            };
        }
        case 'underWay':
            return { value: training.name, note: t('underWay'), isDone: false, action: t('continue'), open: () => navigation.navigate('Workout'), changes: [] };
        case 'done': {
            const { quickId } = training;
            return {
                value: training.name, note: t('done'), isDone: true, action: null, open: openPlan,
                changes: quickId ? [{ key: 'undo', title: t('undo'), run: () => { void change(deleteWorkout(quickId)); } }] : [],
            };
        }
    }
};
