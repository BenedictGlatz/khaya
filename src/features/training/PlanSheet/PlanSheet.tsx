import React, { useMemo } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import {
    aimsOf, copyDay, createTrainingId, planCover, statusOfSets, unitsOn, weeklySets, unitsOnWeekday, withDay, withDayAdded, withDayMoved, withDayShared, withRestDays, withUnitsOn, withoutDay,
} from '@core/training';
import type { BodyPart, MuscleShares, PlannedExercise, SetsStatus, TrainingDay, TrainingSplit } from '@core/training';
import { confirmAlert } from '@core/utils/confirmAlert';
import BottomSheet from '@shared/BottomSheet';
import { useToday } from '@shared/useToday';
import { useTranslations } from '@i18n/useTranslations';
import type { Training } from '../useTraining';
import DayStep from './DayStep';
import ExercisesStep from './ExercisesStep';
import MusclesStep from './MusclesStep';
import PlanListStep from './PlanListStep';
import PlanTabs from './PlanTabs';
import RhythmStep from './RhythmStep';
import WeekdaysStep from './WeekdaysStep';
import { useDayDraft } from './useDayDraft';
import strings from './PlanSheet.i18n';

/**
 * What the sheet shows: which plan, when its trainings are, and how well it covers the muscles are its tabs; a training and the exercises
 * to add to it open from the second one.
 */
export type PlanStep = 'plan' | 'flow' | 'day' | 'exercises' | 'muscles';

/** Where the sheet is. */
export interface PlanPlace {
    step: PlanStep;
    /** The training that is open; left out, today's or the plan's first. */
    dayId?: string;
}

/** Props of {@link PlanSheet}. */
export interface PlanSheetProps {
    visible: boolean;
    place: PlanPlace;
    onPlace: (place: PlanPlace) => void;
    training: Training;
    /** Tells about a change that could not be saved. */
    orWarn: (change: Promise<boolean>) => Promise<boolean>;
    /** Starts a workout of the training as it is in the sheet, or goes on with it. */
    onStart: (day: TrainingDay) => void;
    onClose: () => void;
}

/**
 * The sheet with everything about the training plan in three tabs (ADR 0070): the plan in use, its weekdays or rhythm with the
 * trainings to open, and how well it covers the muscles. Everything saves itself.
 * @param props - Component props, see {@link PlanSheetProps}
 * @returns The sheet
 */
const PlanSheet = ({ visible, place, onPlace, training, orWarn, onStart, onClose }: PlanSheetProps): ReactElement => {
    const { t } = useTranslations(strings);
    const today = useToday();
    const { active, changePlan } = training;
    const day = active ? active.days.find(({ id }) => id === place.dayId) ?? unitsOn(active, today)[0] ?? active.days[0] ?? null : null;
    const [exercises, setExercises] = useDayDraft(day, visible, (dayId, changed) =>
        orWarn(changePlan(split => ({ ...split, days: split.days.map(other => (other.id === dayId ? { ...other, exercises: changed } : other)) }))));

    // The plan as it is in the sheet: what was changed in the open training a moment ago is not stored yet.
    const dayId = day?.id;
    const current = useMemo(
        () => active && { ...active, days: active.days.map(other => (other.id === dayId ? { ...other, exercises: [...exercises] } : other)) },
        [active, dayId, exercises],
    );
    const { catalogue, exerciseById, level, focuses } = training;
    const goals = useMemo(() => ({ level, focuses }), [level, focuses]);
    const { cover, statusOf } = useMemo(() => {
        const musclesOf = (id: string): MuscleShares => exerciseById.get(id)?.muscles ?? {};
        const counts = current ? weeklySets(current, musclesOf) : [];
        return {
            cover: current ? planCover(current, musclesOf, goals) : [],
            statusOf: new Map<BodyPart, SetsStatus>(counts.map(count => [count.part, statusOfSets(count, aimsOf(count.part, goals.level, goals.focuses[count.part]))])),
        };
    }, [current, exerciseById, goals]);

    const canOpen = (step: PlanStep): boolean => step === 'plan' || (step === 'flow' || step === 'muscles' ? active !== null : day !== null);
    const step = canOpen(place.step) ? place.step : active ? 'flow' : 'plan';
    const goTo = (next: PlanStep, dayId = place.dayId): void => onPlace({ step: next, dayId });
    const change = (to: (split: TrainingSplit) => TrainingSplit): void => { void orWarn(changePlan(to)); };

    const changeExercises = (id: string, to: (exercises: readonly PlannedExercise[]) => PlannedExercise[]): void => {
        // The open training is stored by its own draft, which would else put back what it had.
        if (id === dayId) setExercises(to(exercises));
        else change(split => ({ ...split, days: split.days.map(other => (other.id === id ? { ...other, exercises: to(other.exercises) } : other)) }));
    };

    // A new training is stored right away, under a name it can keep, and shown to put its exercises in.
    const addDay = async (added: TrainingDay, put: (split: TrainingSplit) => TrainingSplit): Promise<void> => {
        if (await orWarn(changePlan(put))) goTo('day', added.id);
    };
    const newDay = (): TrainingDay => ({ id: createTrainingId(), name: t('newDayName', { number: (active?.days.length ?? 0) + 1 }), exercises: [] });
    const addOnWeekday = (weekday: number): void => {
        const added = newDay();
        void addDay(added, split => withUnitsOn(withDay(split, added), weekday, [...unitsOnWeekday(split, weekday).map(({ id }) => id), added.id]));
    };
    const addInRhythm = (leadId: string | null): void => {
        const added = newDay();
        void addDay(added, split => (leadId ? withDayAdded(split, leadId, added) : withDay(split, added)));
    };
    const toggleOnWeekday = (weekday: number, dayId: string): void => {
        change(split => {
            const chosen = unitsOnWeekday(split, weekday).map(({ id }) => id);
            return withUnitsOn(split, weekday, chosen.includes(dayId) ? chosen.filter(id => id !== dayId) : [...chosen, dayId]);
        });
    };
    const askToDelete = (removed: TrainingDay): void => confirmAlert(
        t('deleteDayTitle'), t('deleteDayMessage', { name: removed.name }),
        () => {
            goTo('flow', undefined);
            change(split => withoutDay(split, removed.id));
        },
        undefined, { icon: 'trash' },
    );

    const renderStep = (): ReactElement | null => {
        if (step === 'plan' || !active || !current) return <PlanListStep training={training} orWarn={orWarn} onFlow={() => goTo('flow')} />;
        if (step === 'flow') {
            return active.rhythm ? (
                <RhythmStep
                    split={current}
                    onOpen={id => goTo('day', id)}
                    onToday={rhythmStep => { void orWarn(training.setRhythmToday(rhythmStep)); }}
                    onMove={(from, to) => change(split => withDayMoved(split, from, to))}
                    onRest={(leadId, by) => change(split => withRestDays(split, leadId, by))}
                    onShare={(leadId, dayId, isIn) => change(split => withDayShared(split, leadId, dayId, isIn))}
                    onNew={addInRhythm}
                    onDone={onClose}
                />
            ) : <WeekdaysStep split={current} onOpen={id => goTo('day', id)} onToggle={toggleOnWeekday} onNew={addOnWeekday} onDone={onClose} />;
        }
        if (step === 'muscles') return <MusclesStep split={current} catalogue={catalogue} goals={goals} cover={cover} statusOf={statusOf} onChange={changeExercises} onDone={onClose} />;
        if (!day) return null;
        if (step === 'exercises') {
            return (
                <ExercisesStep
                    catalogue={catalogue}
                    exercises={exercises}
                    statusOf={statusOf}
                    onChange={setExercises}
                    onSaveExercise={exercise => orWarn(training.storeExercise(exercise))}
                    onDone={() => goTo('day', day.id)}
                />
            );
        }
        return (
            <DayStep
                key={day.id}
                day={day}
                days={active.days}
                onDay={dayId => goTo('day', dayId)}
                exercises={exercises}
                onChange={setExercises}
                exerciseById={exerciseById}
                onRename={name => change(split => ({ ...split, days: split.days.map(other => (other.id === day.id ? { ...other, name } : other)) }))}
                onCopy={() => {
                    const copy = copyDay({ ...day, exercises: [...exercises] }, t('copyName', { name: day.name }));
                    void addDay(copy, split => withDay(split, copy));
                }}
                onDelete={() => askToDelete(day)}
                onAdd={() => goTo('exercises', day.id)}
                isUnderWay={training.openWorkout?.dayId === day.id}
                onStart={() => onStart({ ...day, exercises: [...exercises] })}
                onBack={() => goTo('flow', day.id)}
            />
        );
    };

    return (
        <BottomSheet visible={visible} onClose={onClose} isTall avoidKeyboard testID="plan-sheet">
            <PlanTabs
                current={step === 'plan' || step === 'muscles' ? step : 'flow'}
                hasPlan={active !== null}
                openMuscles={cover.filter(({ status }) => status !== 'best').length}
                onTab={tab => goTo(tab)}
            />
            <View style={styles.step}>{renderStep()}</View>
        </BottomSheet>
    );
};

const styles = StyleSheet.create({
    step: { flex: 1 },
});

export default PlanSheet;
