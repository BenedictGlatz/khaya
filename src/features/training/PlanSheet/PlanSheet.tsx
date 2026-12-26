import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import {
    copyDay, createTrainingId, unitsOn, unitsOnWeekday, withDay, withDayAdded, withDayMoved, withDayShared, withRestDays, withUnitsOn, withoutDay,
} from '@core/training';
import type { TrainingDay, TrainingSplit } from '@core/training';
import { confirmAlert } from '@core/utils/confirmAlert';
import BottomSheet from '@shared/BottomSheet';
import { useToday } from '@shared/useToday';
import { useTranslations } from '@i18n/useTranslations';
import type { Training } from '../useTraining';
import DayStep from './DayStep';
import ExercisesStep from './ExercisesStep';
import PlanListStep from './PlanListStep';
import RhythmStep from './RhythmStep';
import StepNav from './StepNav';
import WeekdaysStep from './WeekdaysStep';
import { useDayDraft } from './useDayDraft';
import strings from './PlanSheet.i18n';

/** The four steps: which plan, when its trainings are, one training, and its exercises. */
export type PlanStep = 'plan' | 'flow' | 'day' | 'exercises';

/** Where the sheet is. */
export interface PlanPlace {
    step: PlanStep;
    /** The training of the last two steps; left out, today's or the plan's first. */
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
 * The sheet with everything about the training plan in four steps (#511): the plan in use, its weekdays or rhythm, a training, and
 * the exercises to add to it. Everything saves itself.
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

    const canOpen = (step: PlanStep): boolean => step === 'plan' || (step === 'flow' ? active !== null : day !== null);
    const step = canOpen(place.step) ? place.step : active ? 'flow' : 'plan';
    const goTo = (next: PlanStep, dayId = place.dayId): void => onPlace({ step: next, dayId });
    const change = (to: (split: TrainingSplit) => TrainingSplit): void => { void orWarn(changePlan(to)); };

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
        // What was last put somewhere is what the next step shows.
        goTo('flow', dayId);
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
        if (step === 'plan' || !active) return <PlanListStep training={training} orWarn={orWarn} onFlow={() => goTo('flow')} />;
        if (step === 'flow') {
            return active.rhythm ? (
                <RhythmStep
                    split={active}
                    onToday={rhythmStep => { void orWarn(training.setRhythmToday(rhythmStep)); }}
                    onMove={(from, to) => change(split => withDayMoved(split, from, to))}
                    onRest={(leadId, by) => change(split => withRestDays(split, leadId, by))}
                    onShare={(leadId, dayId, isIn) => change(split => withDayShared(split, leadId, dayId, isIn))}
                    onNew={addInRhythm}
                    onBack={() => goTo('plan')}
                    onDone={onClose}
                />
            ) : <WeekdaysStep split={active} onToggle={toggleOnWeekday} onNew={addOnWeekday} onBack={() => goTo('plan')} onDone={onClose} />;
        }
        if (!day) return null;
        if (step === 'exercises') {
            return (
                <ExercisesStep
                    catalogue={training.catalogue}
                    exercises={exercises}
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
                exerciseById={training.exerciseById}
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
            <StepNav current={step} canOpen={canOpen} onStep={next => goTo(next)} />
            <View style={styles.step}>{renderStep()}</View>
        </BottomSheet>
    );
};

const styles = StyleSheet.create({
    step: { flex: 1 },
});

export default PlanSheet;
