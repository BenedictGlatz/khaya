import { useCallback, useMemo, useRef, useState } from 'react';
import { activeSplitOf, buildCatalogue, keepRhythmToday, measuredSplit, openWorkoutOf, trainingLevel, withRhythmStart, withoutExercise } from '@core/training';
import type { BodyPart, Exercise, MuscleFocus, MuscleFocuses, PlanVersion, StoredExercise, TrainingDay, TrainingLevel, TrainingSplit, Workout } from '@core/training';
import exerciseNames from '@core/training/exerciseLibrary.i18n';
import {
    deleteExercise, deleteTrainingSplit, deleteWorkout, loadActiveSplitId, loadMuscleFocuses, loadStoredExercises, loadTrainingSplits, loadUserProfile, loadWorkouts, recordPlanVersion,
    saveActiveSplitId, saveExercise, saveMuscleFocuses, saveTrainingSplit,
} from '@core/storage';
import { useTranslations } from '@i18n/useTranslations';
import type { ISODate } from '@core/storage/types';
import { DEFAULT_WEEK_START_DAY, toLocalISODate, toWeekStartDay } from '@core/utils/dates';
import { logTraining } from '@shared/logTraining';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

/** What {@link useTraining} gives the training page. Every change answers whether it was saved. */
export interface Training {
    /** False until the first load is done, so the page does not flash its empty state. */
    loaded: boolean;
    /** What was planned from which day on, for the calendar. */
    history: readonly PlanVersion[];
    splits: TrainingSplit[];
    /** The split trained at the moment, or null when there is none. */
    active: TrainingSplit | null;
    /** Every exercise by name, and by id. */
    catalogue: Exercise[];
    exerciseById: ReadonlyMap<string, Exercise>;
    /** The level the profile's training experience gives, or null without it. */
    level: TrainingLevel | null;
    /** The weekday weeks start on, 0 = Sunday. */
    weekStartDay: number;
    /** The weak and strong points. */
    focuses: MuscleFocuses;
    setFocus: (target: BodyPart, focus: MuscleFocus | undefined) => Promise<boolean>;
    chooseSplit: (id: string) => Promise<boolean>;
    /** Adds the split and makes it the active one. */
    addSplit: (split: TrainingSplit) => Promise<boolean>;
    /** Saves a plan that is not the active one, such as a copy. */
    storeSplit: (split: TrainingSplit) => Promise<boolean>;
    removeSplit: (id: string) => Promise<boolean>;
    /** Changes the active split, from what is stored at that moment. In a rhythm today stays what it is. */
    changePlan: (change: (split: TrainingSplit) => TrainingSplit) => Promise<boolean>;
    /** Puts the first day of the rhythm on a date; nothing is due before one that is still to come. */
    startRhythm: (date: ISODate) => Promise<boolean>;
    /** Every workout, the oldest first, and the one under way. */
    workouts: Workout[];
    openWorkout: Workout | null;
    /** Starts a workout of the day, and ends one still under way with what was done in it. */
    startDay: (day: TrainingDay) => Promise<boolean>;
    /** Logs the day as done, as planned; with a date, for that past day. */
    logDay: (day: TrainingDay, date?: ISODate) => Promise<boolean>;
    removeWorkout: (id: string) => Promise<boolean>;
    storeExercise: (exercise: StoredExercise) => Promise<boolean>;
    /** Deletes one of the user's own exercises, also from every split. */
    removeExercise: (id: string) => Promise<boolean>;
    /** Puts a changed library exercise back as it was. */
    resetExercise: (id: string) => Promise<boolean>;
}

/**
 * The splits and exercises of the training page, and everything that changes them.
 * @returns See {@link Training}
 */
export const useTraining = (): Training => {
    const { t, language } = useTranslations(exerciseNames);
    const [loaded, setLoaded] = useState(false);
    const [storedSplits, setSplits] = useState<TrainingSplit[]>([]);
    const [stored, setStored] = useState<StoredExercise[]>([]);
    const [workouts, setWorkouts] = useState<Workout[]>([]);
    const [openWorkout, setOpenWorkout] = useState<Workout | null>(null);
    const [activeId, setActiveId] = useState<string | null>(null);

    const [history, setHistory] = useState<readonly PlanVersion[]>([]);
    const [level, setLevel] = useState<TrainingLevel | null>(null);
    const [weekStartDay, setWeekStartDay] = useState(DEFAULT_WEEK_START_DAY);
    const [focuses, setFocuses] = useState<MuscleFocuses>({});

    const reload = useCallback(async (): Promise<void> => {
        const [loadedSplits, loadedExercises, loadedActive, loadedFocuses, profile, loadedWorkouts] = await Promise.all([
            loadTrainingSplits(), loadStoredExercises(), loadActiveSplitId(), loadMuscleFocuses(), loadUserProfile(), loadWorkouts(),
        ]);
        // With every load, not only after a change here: another device or Claude may have changed the plan.
        setHistory(await recordPlanVersion(activeSplitOf(loadedSplits, loadedActive), toLocalISODate(new Date())));
        setSplits(loadedSplits);
        setStored(loadedExercises);
        setActiveId(loadedActive);
        setWorkouts(loadedWorkouts);
        setOpenWorkout(openWorkoutOf(loadedWorkouts, new Date()));
        setFocuses(loadedFocuses);
        setLevel(trainingLevel(profile?.settings?.trainingSince, new Date()));
        setWeekStartDay(toWeekStartDay(profile?.settings?.weekStartDay));
        setLoaded(true);
    }, []);
    useLoadWhenShown(useCallback(() => { void reload(); }, [reload]));

    // Shows what is stored after a change, also when only a part of it could be saved.
    const after = async (change: Promise<boolean>): Promise<boolean> => {
        const saved = await change;
        await reload();
        return saved;
    };

    const catalogue = useMemo(() => buildCatalogue(stored, id => t(id), language), [stored, t, language]);
    const exerciseById = useMemo(() => new Map(catalogue.map(exercise => [exercise.id, exercise])), [catalogue]);
    // A plan from before the measures, or an exercise whose measure was changed, is shown in the measure of now.
    const splits = useMemo(
        () => storedSplits.map(split => measuredSplit(split, id => exerciseById.get(id)?.measure ?? 'sets')),
        [storedSplits, exerciseById],
    );
    const active = activeSplitOf(splits, activeId);

    // Changes of the active split, one after the other and each from what is stored: a day's form saves itself
    // a moment later, and would else put back what another change made in between.
    const lastChange = useRef<Promise<unknown>>(Promise.resolve());
    const changeActive = (change: (split: TrainingSplit) => TrainingSplit): Promise<boolean> => {
        if (!active) return Promise.resolve(false);
        const save = async (): Promise<boolean> => {
            const current = (await loadTrainingSplits()).find(split => split.id === active.id);
            return current ? saveTrainingSplit(change(current)) : false;
        };
        const saved = lastChange.current.then(save, save);
        lastChange.current = saved;
        return after(saved);
    };

    // A change of the days leaves today what it is in the rhythm.
    const changePlan = (change: (split: TrainingSplit) => TrainingSplit): Promise<boolean> =>
        changeActive(split => keepRhythmToday(split, change(split), toLocalISODate(new Date())));

    const addAndChoose = async (split: TrainingSplit): Promise<boolean> => (await saveTrainingSplit(split)) && saveActiveSplitId(split.id);

    const deleteEverywhere = async (id: string): Promise<boolean> => {
        // One after the other: each save rewrites the stored splits.
        for (const split of splits) {
            const cleaned = withoutExercise(split, id);
            if (cleaned !== split && !(await saveTrainingSplit(cleaned))) return false;
        }
        return deleteExercise(id);
    };

    const setFocus = (target: BodyPart, focus: MuscleFocus | undefined): Promise<boolean> => {
        const { [target]: _before, ...others } = focuses;
        const next: MuscleFocuses = focus ? { ...others, [target]: focus } : others;
        // Shown at once, so the choice does not lag behind the finger.
        setFocuses(next);
        return after(saveMuscleFocuses(next));
    };

    return {
        history, level, weekStartDay, focuses, setFocus,
        loaded, splits, active, catalogue, exerciseById, changePlan,
        chooseSplit: id => after(saveActiveSplitId(id)),
        addSplit: split => after(addAndChoose(split)),
        storeSplit: split => after(saveTrainingSplit(split)),
        removeSplit: id => after(deleteTrainingSplit(id)),
        startRhythm: date => changeActive(split => withRhythmStart(split, date, toLocalISODate(new Date()))),
        workouts, openWorkout,
        startDay: day => after(logTraining(day, exerciseById, false)),
        logDay: (day, date) => after(logTraining(day, exerciseById, true, date)),
        removeWorkout: id => after(deleteWorkout(id)),
        storeExercise: exercise => after(saveExercise(exercise)),
        removeExercise: id => after(deleteEverywhere(id)),
        resetExercise: id => after(deleteExercise(id)),
    };
};
