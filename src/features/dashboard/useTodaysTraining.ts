import { useCallback, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { playSound } from '@core/sound';
import { deleteWorkout, loadActiveSplitId, loadIllDays, loadStoredExercises, loadTrainingSplits, loadWorkouts, saveIllDay } from '@core/storage';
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
    key: 'done' | 'undo' | 'skip' | 'ill' | 'train' | 'rest';
    title: string;
    run: () => void;
}

/** The main thing to do about today's training. */
export interface TrainingAction {
    title: string;
    /** Whether it leads straight into the workout, which the play button on the tile does. */
    isStart: boolean;
    run: () => void;
}

/** What the training card and tile say and do. */
export interface TodaysTrainingView {
    /** The training's name, or that it is a rest day. */
    value: string;
    /** The line under it: its sets, the next training, or what is missing. */
    note: string;
    isDone: boolean;
    /** Starts the training, goes on with the one under way or sets up the plan; null when there is nothing to do. */
    action: TrainingAction | null;
    /** Opens the Training tab. */
    openTab: () => void;
    /** Logging it as done, leaving it out, being ill, training on a rest day, and taking each back (#500). */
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

    const [isIll, setIsIll] = useState(false);

    // Two quick taps start one workout.
    const isStarting = useRef(false);

    const reload = useCallback(async (): Promise<void> => {
        const [splits, activeId, workouts, illDays] = await Promise.all([loadTrainingSplits(), loadActiveSplitId(), loadWorkouts(), loadIllDays()]);
        setIsIll(illDays.has(today));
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
    const store = async (day: TrainingDay, isDone: boolean): Promise<boolean> => {
        const catalogue = buildCatalogue(await loadStoredExercises(), id => nameOf(id), language);
        return change(logTraining(day, new Map(catalogue.map(exercise => [exercise.id, exercise])), isDone));
    };
    const logAsDone = async (day: TrainingDay): Promise<void> => {
        if (await store(day, true)) playSound('done');
    };
    const start = async (day: TrainingDay): Promise<void> => {
        if (isStarting.current) return;
        isStarting.current = true;
        try {
            if (await store(day, false)) navigation.navigate('Workout');
        } finally {
            isStarting.current = false;
        }
    };
    const openTab = (): void => navigation.navigate('Training');
    const setUp: TrainingAction = { title: t('setUp'), isStart: false, run: openTab };
    // A training without exercises has nothing to start: they are added first.
    const actionFor = (day: TrainingDay): TrainingAction => (day.exercises.length > 0
        ? { title: t('start'), isStart: true, run: () => { void start(day); } }
        : { title: t('open'), isStart: false, run: () => navigation.navigate('Training', { dayId: day.id }) });
    const setType = (key: 'skip' | 'train' | 'rest', type: 'training' | 'rest' | null): TrainingChange[] =>
        (activity ? [{ key, title: t(key), run: () => activity.setType(type) }] : []);
    // Being ill leaves the training out without counting as missed (#577); training after all takes it back.
    const beIll = (ill: boolean): void => {
        setIsIll(ill);
        void saveIllDay(today, ill);
        activity?.setType(ill ? 'rest' : null);
    };
    // A day without a training in the plan: with kinds of day in the profile it can be trained all the same.
    const unplanned = (view: Omit<TodaysTrainingView, 'changes' | 'isDone' | 'openTab'>): TodaysTrainingView => {
        if (activity?.type === 'training') return { ...view, openTab, value: t('extraDay'), note: t('extraNote'), isDone: false, changes: setType('rest', 'rest') };
        return { ...view, openTab, isDone: false, changes: activity?.type ? setType('train', 'training') : [] };
    };

    switch (training.kind) {
        case 'none':
            return unplanned({ value: t('nothing'), note: t('noPlan'), action: setUp });
        case 'unassigned':
            return unplanned({ value: t('nothing'), note: t('noWeekdays'), action: setUp });
        case 'rest': {
            const weekday = WEEKDAYS_FROM_MONDAY.find(day => day.value === training.nextWeekday)?.key ?? 'mon';
            return unplanned({ value: t('restDay'), note: t('next', { weekday: t(`common:weekday_${weekday}`), name: training.next.name }), action: null });
        }
        case 'planned': {
            const { day } = training;
            const { sets } = countSets(day.exercises);
            const minutes = plannedMinutes(day.exercises);
            // With several trainings a day: which one it is.
            const place = training.total > 1 ? [t('unit', { number: training.done + 1, total: training.total })] : [];
            const amounts = [...place, ...(sets > 0 || minutes === 0 ? [t('sets', { count: sets })] : []), ...(minutes > 0 ? [t('minutes', { minutes: minutes.toLocaleString(language) })] : [])];
            if (isIll) return { value: day.name, note: t('illNote'), isDone: false, action: null, openTab, changes: [{ key: 'train', title: t('train'), run: () => beIll(false) }] };
            if (activity?.chosenType === 'rest') {
                return { value: day.name, note: activity.type ? t('skippedAsRest') : t('skipped'), isDone: false, action: null, openTab, changes: setType('train', null) };
            }
            return {
                value: day.name, note: amounts.join(' · '), isDone: false, action: actionFor(day), openTab,
                changes: [
                    ...(day.exercises.length > 0 ? [{ key: 'done' as const, title: t('markDone'), run: () => { void logAsDone(day); } }] : []),
                    ...setType('skip', 'rest'),
                    { key: 'ill' as const, title: t('ill'), run: () => beIll(true) },
                ],
            };
        }
        case 'underWay':
            return { value: training.name, note: t('underWay'), isDone: false, action: { title: t('continue'), isStart: true, run: () => navigation.navigate('Workout') }, openTab, changes: [] };
        case 'done': {
            const { quickId } = training;
            return {
                value: training.name, note: t('done'), isDone: true, action: null, openTab,
                changes: quickId ? [{ key: 'undo', title: t('undo'), run: () => { void change(deleteWorkout(quickId)); } }] : [],
            };
        }
    }
};
