import React, { useEffect, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
    aimsOf, copyDay, createTrainingId, planCover, statusOfSets, unitsOn, weeklySets, unitsOnWeekday, withDay, withDayAdded, withDayMoved, withDayShared, withEachExercise, withRestDays, withUnitsOn, withoutDay,
} from '@core/training';
import type { BodyPart, MuscleShares, PlannedExercise, SetsStatus, TrainingDay, TrainingSplit } from '@core/training';
import { confirmAlert } from '@core/utils/confirmAlert';
import BottomSheet from '@shared/BottomSheet';
import SwipePages from '@shared/SwipePages';
import { useToday } from '@shared/useToday';
import { useTranslations } from '@i18n/useTranslations';
import PlanIntro, { IntroTargetsProvider, introStep, isForSteps, useIntroTargets, usePlanIntro } from '../PlanIntro';
import { useEndurance } from '../useEndurance';
import type { Training } from '../useTraining';
import DayStep from './DayStep';
import ExercisesStep from './ExercisesStep';
import MusclesStep from './MusclesStep';
import PlanListStep from './PlanListStep';
import PlanTabs, { TABS } from './PlanTabs';
import type { PlanTab } from './PlanTabs';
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
 * trainings to open, and how well it covers the muscles. A swipe turns to the tab beside it. Everything saves itself.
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

    const endurance = useEndurance(current, exerciseById);

    const targets = useIntroTargets();
    const intro = usePlanIntro();
    const canOpen = (step: PlanStep): boolean => step === 'plan' || (step === 'flow' || step === 'muscles' ? active !== null : day !== null);
    const step = canOpen(place.step) ? place.step : active ? 'flow' : 'plan';
    const goTo = (next: PlanStep, dayId = place.dayId): void => onPlace({ step: next, dayId });
    const introduced = visible && current ? introStep(intro.state, { step, split: current, dayId: day?.id }) : null;
    // A first plan has no training yet: from here on it goes through its steps, also once there is one. The muscles are the last.
    const isNew = visible && current !== null && intro.state === 'new' && isForSteps(intro.state, current);
    const isLast = visible && intro.state === 'begun' && step === 'muscles';
    const { begin, finish } = intro;
    useEffect(() => {
        if (isNew) begin();
        if (isLast) finish();
    }, [isNew, isLast, begin, finish]);
    const [isDragging, setIsDragging] = useState(false);
    const change = (to: (split: TrainingSplit) => TrainingSplit): void => { void orWarn(changePlan(to)); };

    const changeExercises = (id: string, to: (exercises: readonly PlannedExercise[]) => PlannedExercise[]): void => {
        // The open training is stored by its own draft, which would else put back what it had.
        if (id === dayId) setExercises(to(exercises));
        else change(split => ({ ...split, days: split.days.map(other => (other.id === id ? { ...other, exercises: to(other.exercises) } : other)) }));
    };

    // What concerns several exercises of the plan, such as the week of a cycle they share.
    const changeAllExercises = (to: (entry: PlannedExercise) => PlannedExercise): void => {
        setExercises(exercises.map(to));
        const others = (active?.days ?? []).filter(other => other.id !== dayId).flatMap(other => other.exercises);
        if (others.some(entry => to(entry) !== entry)) change(split => withEachExercise(split, to, dayId));
    };

    // A new training is stored right away, under a name it can keep, and shown to put its exercises in.
    const addDay = async (added: TrainingDay, put: (split: TrainingSplit) => TrainingSplit): Promise<void> => {
        if (await orWarn(changePlan(put))) goTo('day', added.id);
    };
    const newDay = (): TrainingDay => ({ id: createTrainingId(), name: t('newDayName', { number: (active?.days.length ?? 0) + 1 }), exercises: [] });
    const addOnWeekday = (weekday: number | null): void => {
        const added = newDay();
        void addDay(added, split => (weekday === null ? withDay(split, added) : withUnitsOn(withDay(split, added), weekday, [...unitsOnWeekday(split, weekday).map(({ id }) => id), added.id])));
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

    const renderTab = (tab: PlanTab, isInFront: boolean): ReactElement => {
        if (tab === 'plan' || !active || !current) return <PlanListStep training={training} orWarn={orWarn} isInFront={isInFront} onFlow={() => goTo('flow')} />;
        if (tab === 'flow') {
            const isNudging = isInFront && (introduced?.say === 'day' || introduced?.say === 'keys');
            return active.rhythm ? (
                <RhythmStep
                    split={current}
                    exerciseById={exerciseById}
                    isInFront={isInFront}
                    isNudging={isNudging}
                    onOpen={id => goTo('day', id)}
                    onStart={date => { void orWarn(training.startRhythm(date)); }}
                    onMove={(from, to) => change(split => withDayMoved(split, from, to))}
                    onRest={(leadId, by) => change(split => withRestDays(split, leadId, by))}
                    onShare={(leadId, dayId, isIn) => change(split => withDayShared(split, leadId, dayId, isIn))}
                    onNew={addInRhythm}
                    onDragging={setIsDragging}
                    onDone={onClose}
                />
            ) : <WeekdaysStep split={current} exerciseById={exerciseById} isInFront={isInFront} isNudging={isNudging} onOpen={id => goTo('day', id)} onToggle={toggleOnWeekday} onNew={addOnWeekday} onDone={onClose} />;
        }
        return <MusclesStep split={current} catalogue={catalogue} goals={goals} cover={cover} statusOf={statusOf} endurance={endurance} isInFront={isInFront} onChange={changeExercises} onDone={onClose} />;
    };
    const renderTabs = (tab: PlanTab): ReactElement => {
        // Without a plan there is only the list to make one in.
        const tabAt = (by: number): PlanTab | undefined => (by === 0 || active ? TABS[TABS.indexOf(tab) + by] : undefined);
        const [previous, next] = [tabAt(-1), tabAt(1)];
        return (
            // A modal is a window of its own on Android, where gestures need a root of their own.
            <GestureHandlerRootView style={styles.step}>
                <SwipePages
                    pageKey={tab}
                    onPrevious={previous && (() => goTo(previous))}
                    onNext={next && (() => goTo(next))}
                    keyOf={by => tabAt(by) ?? `none${by}`}
                    renderPage={by => {
                        const shown = tabAt(by);
                        return shown ? renderTab(shown, by === 0) : null;
                    }}
                    isFilling
                    isPaused={isDragging}
                    testID="plan-swipe"
                />
            </GestureHandlerRootView>
        );
    };
    const renderStep = (): ReactElement | null => {
        if (step === 'plan' || step === 'flow' || step === 'muscles') return renderTabs(step);
        if (!day || !active) return null;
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
                progress={{ workouts: training.workouts, today, weekStartDay: training.weekStartDay, onChangeAll: changeAllExercises }}
                exerciseById={exerciseById}
                statusOf={statusOf}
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
        <BottomSheet
            visible={visible}
            onClose={onClose}
            isTall
            avoidKeyboard
            overlay={introduced ? <PlanIntro step={introduced} targets={targets} onFinish={finish} /> : null}
            testID="plan-sheet"
        >
            <IntroTargetsProvider value={targets}>
                <PlanTabs
                    current={step === 'plan' || step === 'muscles' ? step : 'flow'}
                    hasPlan={active !== null}
                    // Whoever trains endurance alone is not asked for sets.
                    openMuscles={endurance.focus === 'endurance' ? 0 : cover.filter(({ status }) => status !== 'best').length}
                    onTab={tab => goTo(tab)}
                />
                <View style={styles.step}>{renderStep()}</View>
            </IntroTargetsProvider>
        </BottomSheet>
    );
};

const styles = StyleSheet.create({
    step: { flex: 1 },
});

export default PlanSheet;
