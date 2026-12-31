import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { playSound } from '@core/sound';
import { aimsOf, biggestGain, calendarDay, statusOfSets, weekDates, weeklySets, withEachExercise } from '@core/training';
import type { TrainingDay, TrainingSplit } from '@core/training';
import { confirmAlert } from '@core/utils/confirmAlert';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import Button from '@shared/Button';
import Card from '@shared/Card';
import { useToday } from '@shared/useToday';
import { useTranslations } from '@i18n/useTranslations';
import PopupMenu, { useMenuAnchor } from '../PopupMenu';
import ProgressionNotes from '../ProgressionNotes';
import { WeekCard } from '../TrainingCalendar';
import TrainingTree, { treeRows, useNewDay } from '../TrainingTree';
import type { TreeRow } from '../TrainingTree';
import { FIRST_ROW_TOP, ROW_HEIGHT, TRUNKS } from '../TrainingTree/treeShapes';
import WeeklySetsTile from '../WeeklySetsTile';
import { tellSpot, useDoneStage } from '../WorkoutDone';
import { useEndurance } from '../useEndurance';
import type { Training } from '../useTraining';
import strings from './TrainingOverview.i18n';

const MENU_WIDTH = 240;

/** Props of {@link TrainingOverview}. */
export interface TrainingOverviewProps {
    training: Training;
    /** The plan trained at the moment, with at least one training. */
    split: TrainingSplit;
    /** Tells about a change that could not be saved. */
    orWarn: (change: Promise<boolean>) => Promise<boolean>;
    /** Starts a training, or goes on with it when it is under way. */
    onStart: (day: TrainingDay) => void;
    /** Goes on with the training under way, whichever it is. */
    onContinue: () => void;
    onOpenDay: (day: TrainingDay) => void;
    onOpenCalendar: () => void;
    onOpenSets: () => void;
}

/**
 * The three cards of the Training tab: the tree with yesterday, today and the days after, this week of the calendar, and
 * the body coloured by the week's sets.
 * @param props - Component props, see {@link TrainingOverviewProps}
 * @returns The cards
 */
const TrainingOverview = ({ training, split, orWarn, onStart, onContinue, onOpenDay, onOpenCalendar, onOpenSets }: TrainingOverviewProps): ReactElement => {
    const { t } = useTranslations(strings);
    const isFocused = useIsFocused();
    // Under "Done!" nothing can be seen yet: the tree waits with its branch.
    const doneStage = useDoneStage();
    const isShown = isFocused && !doneStage?.isCovered;
    const today = useToday();
    const { isNewDay, markSeen } = useNewDay(today);
    const { ref, anchor, open, close } = useMenuAnchor();

    const { history, workouts, openWorkout } = training;
    const source = { split, history, workouts };
    const rows = treeRows(source, today);
    const yesterday = toLocalISODate(addDays(fromLocalISODate(today), -1));
    // One of another day has no button in the tree to go on with.
    const isElsewhere = openWorkout !== null && !rows.some(row => row.when === 'today' && !row.workout && row.day?.id === openWorkout.dayId);

    const log = async (row: TreeRow, day: TrainingDay): Promise<void> => {
        if (await orWarn(training.logDay(day, row.when === 'yesterday' ? row.date : undefined))) playSound('done');
    };
    const remove = async (id: string): Promise<void> => {
        if (await orWarn(training.removeWorkout(id))) playSound('untick');
    };
    const toggle = (row: TreeRow): void => {
        const { workout, day } = row;
        if (!workout) {
            if (day) void log(row, day);
        } else if (workout.quick) {
            void remove(workout.id);
        } else {
            // Its weights and sets would be gone with it.
            confirmAlert(t('undoTitle'), t('undoMessage', { name: workout.dayName }), () => { void remove(workout.id); }, undefined, { icon: 'trash' });
        }
    };
    const play = (row: TreeRow): void => {
        if (!row.day) open({ y: FIRST_ROW_TOP + ROW_HEIGHT * rows.findIndex(({ key }) => key === row.key), height: ROW_HEIGHT });
        else if (row.day.exercises.length === 0) onOpenDay(row.day);
        else onStart(row.day);
    };

    const endurance = useEndurance(split, training.exerciseById);
    const statusOf = new Map(weeklySets(split, id => training.exerciseById.get(id)?.muscles ?? {})
        .map(count => [count.part, statusOfSets(count, aimsOf(count.part, training.level, training.focuses[count.part]))]));

    return (
        <>
            {isElsewhere ? <Button title={t('continue', { name: openWorkout.dayName })} onPress={onContinue} testID="training-continue" /> : null}
            <ProgressionNotes
                split={split}
                exerciseById={training.exerciseById}
                workouts={workouts}
                today={today}
                onChangeAll={to => { void orWarn(training.changePlan(plan => withEachExercise(plan, to))); }}
                onOpenDay={onOpenDay}
            />
            <View ref={ref} collapsable={false}>
                {isNewDay === null ? (
                    // As high as the tree, for the moment in which the last day seen is looked up.
                    <Card style={styles.placeholder}>
                        <View style={{ height: TRUNKS[rows.length > 5 ? 6 : 5].height }} />
                    </Card>
                ) : (
                    <TrainingTree
                        rows={rows}
                        rowsBefore={isNewDay ? treeRows(source, yesterday) : null}
                        isShown={isShown}
                        doneWorkoutId={doneStage?.workout.id ?? null}
                        onSpot={tellSpot}
                        onDayChange={markSeen}
                        onToggle={toggle}
                        onPlay={play}
                        onOpen={row => { if (row.day) onOpenDay(row.day); }}
                        openDayId={openWorkout?.dayId ?? null}
                        gainOf={workout => (workout.quick ? null : biggestGain(workout, workouts.filter(({ startedAt }) => startedAt < workout.startedAt)))}
                    />
                )}
            </View>
            <WeekCard days={weekDates(today, training.weekStartDay).map(date => calendarDay(date, today, history, workouts))} onPress={onOpenCalendar} />
            <WeeklySetsTile statusOf={statusOf} endurance={endurance} onPress={onOpenSets} />
            <PopupMenu
                anchor={anchor}
                width={MENU_WIDTH}
                title={t('trainAnyway')}
                entries={split.days.map((day, index) => ({
                    key: day.id,
                    label: day.name,
                    onPress: () => {
                        close();
                        if (day.exercises.length === 0) onOpenDay(day);
                        else onStart(day);
                    },
                    testID: `train-anyway-${index + 1}`,
                }))}
                onClose={close}
                testID="train-anyway"
            />
        </>
    );
};

const styles = StyleSheet.create({
    placeholder: { padding: 0 },
});

export default TrainingOverview;
