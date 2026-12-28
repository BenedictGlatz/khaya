/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { LayoutRectangle } from 'react-native';
import { unitsOnWeekday } from '@core/training';
import type { Exercise, TrainingSplit } from '@core/training';
import { fromLocalISODate } from '@core/utils/dates';
import { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import StudyNote from '@shared/StudyNote';
import { useToday } from '@shared/useToday';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import BackToBackNote, { useBackToBack } from '../BackToBackNote';
import DayChoice, { DAY_KEY_HEIGHT, DAY_KEY_WIDTH, DayKey, Dimmable, choiceHeight, useDayChoice } from '../DayChoice';
import { IntroTarget } from '../PlanIntro';
import FlowFooter from './FlowFooter';
import StepPage, { STEP_PADDING } from './StepPage';
import TrainingLink from './TrainingLink';
import strings from './PlanSheet.i18n';

type Weekday = typeof WEEKDAYS_FROM_MONDAY[number];

const ROW_HEIGHT = 68;

/** Props of {@link WeekdaysStep}. */
export interface WeekdaysStepProps {
    split: TrainingSplit;
    /** Every exercise by its id, for the hint about trainings in a row. */
    exerciseById: ReadonlyMap<string, Exercise>;
    /** False while it only lies beside the tab shown. */
    isInFront: boolean;
    /** Whether the first day presses itself, to show that it can be pressed. */
    isNudging: boolean;
    /** Opens a training. */
    onOpen: (dayId: string) => void;
    /** Adds a training to a weekday, or takes it away. */
    onToggle: (weekday: number, dayId: string) => void;
    /** Makes a new training: on a weekday, or without one. */
    onNew: (weekday: number | null) => void;
    /** Closes the sheet. */
    onDone: () => void;
}

/**
 * The view "Ablauf" of a plan by weekdays: what is trained on each day of the week. A day is a key that opens the choice of its
 * trainings, a tap on a training opens that. While a choice is open the other days turn pale; their keys move it there.
 * @param props - Component props, see {@link WeekdaysStepProps}
 * @returns The page
 */
const WeekdaysStep = ({ split, exerciseById, isInFront, isNudging, onOpen, onToggle, onNew, onDone }: WeekdaysStepProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const today = fromLocalISODate(useToday()).getDay();
    const screen = useWindowDimensions();
    const [width, setWidth] = useState(screen.width);
    const [rows, setRows] = useState<Partial<Record<Weekday['key'], LayoutRectangle>>>({});
    const { open, openAt, close, view } = useDayChoice<Weekday['key']>(isInFront);

    const { pair, close: closeNote } = useBackToBack(split, exerciseById);
    // The hint lies above the days: how far down the page they begin.
    const [noteHeight, setNoteHeight] = useState(0);
    const above = pair ? noteHeight : 0;

    const rowOf = (weekday: Weekday): Pick<LayoutRectangle, 'y' | 'height'> =>
        rows[weekday.key] ?? { y: WEEKDAYS_FROM_MONDAY.indexOf(weekday) * ROW_HEIGHT, height: ROW_HEIGHT };
    const keyTop = (weekday: Weekday): number => rowOf(weekday).y + (rowOf(weekday).height - DAY_KEY_HEIGHT) / 2;
    const height = choiceHeight(split.days.length, false);
    const opened = WEEKDAYS_FROM_MONDAY.find(({ key }) => key === open?.id);

    // The first training of a plan can only be a new one: nothing to choose from.
    const press = (weekday: Weekday): void => {
        if (split.days.length === 0) onNew(weekday.value);
        else openAt(weekday.key, above + keyTop(weekday), height);
    };

    const renderRow = (weekday: Weekday): ReactElement => {
        const units = unitsOnWeekday(split, weekday.value);
        const isRest = units.length === 0;
        const isOpen = open?.id === weekday.key;
        const dayName = t(`common:weekdayLong_${weekday.key}`);
        const dayKey = (
            <DayKey
                label={t(`common:weekday_${weekday.key}`)}
                isToday={weekday.value === today}
                isRest={isRest}
                isNudging={isNudging && weekday === WEEKDAYS_FROM_MONDAY[0]}
                onPress={() => press(weekday)}
                accessibilityLabel={t('chooseUnits', { day: dayName, names: isRest ? t('rest') : units.map(unit => unit.name).join(', ') })}
                testID={`weekday-${weekday.key}`}
            />
        );
        return (
            <Dimmable
                key={weekday.key}
                isDimmed={open !== null && !isOpen}
                // It keeps its height while the choice covers it, whatever is chosen: nothing moves under the finger.
                style={[styles.row, isOpen ? { height: rowOf(weekday).height } : null]}
                pointerEvents="box-none"
                onLayout={event => {
                    const { layout } = event.nativeEvent;
                    setRows(before => ({ ...before, [weekday.key]: layout }));
                }}
            >
                {/* The choice draws the open day's key itself. */}
                {isOpen ? <View style={styles.keyRoom} /> : weekday === WEEKDAYS_FROM_MONDAY[0] ? <IntroTarget name="day">{dayKey}</IntroTarget> : dayKey}
                <View style={styles.units} pointerEvents={open ? 'none' : 'auto'}>
                    {isOpen ? null : units.map((unit, index) => (
                        <Pressable key={unit.id} style={styles.unit} onPress={() => onOpen(unit.id)} accessibilityRole="button" accessibilityLabel={`${dayName}: ${unit.name}`} testID={`weekday-${weekday.key}-${index + 1}`}>
                            <TrainingLink day={unit} />
                        </Pressable>
                    ))}
                    {/* Nothing to open: there a tap chooses too. Out of the way of the key beside it, which says so. */}
                    {isRest && !isOpen ? <Pressable style={styles.unit} onPress={() => press(weekday)} tabIndex={-1} accessible={false} testID={`weekday-${weekday.key}-rest`}><Text style={styles.rest}>{t('rest')}</Text></Pressable> : null}
                </View>
            </Dimmable>
        );
    };

    return (
        <StepPage footer={<FlowFooter onNew={() => onNew(null)} onDone={onDone} />} view={view} testID="plan-flow">
            {pair ? (
                <Dimmable isDimmed={open !== null} style={styles.note} pointerEvents={open ? 'none' : 'auto'} onLayout={event => setNoteHeight(event.nativeEvent.layout.height)}>
                    <BackToBackNote pair={pair} onClose={closeNote} />
                </Dimmable>
            ) : null}
            <View style={[styles.list, open && opened ? { minHeight: keyTop(opened) - open.offset + height } : null]} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
                {open ? <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} testID="day-choice-close" /> : null}
                {WEEKDAYS_FROM_MONDAY.map(renderRow)}
                {open && opened ? (
                    <DayChoice
                        key={opened.key}
                        x={STEP_PADDING}
                        y={keyTop(opened)}
                        label={t(`common:weekday_${opened.key}`)}
                        name={t(`common:weekdayLong_${opened.key}`)}
                        isToday={opened.value === today}
                        keyTestID={`weekday-${opened.key}`}
                        width={width}
                        offset={open.offset}
                        days={split.days}
                        chosen={unitsOnWeekday(split, opened.value).map(({ id }) => id)}
                        canBeEmpty
                        onToggle={dayId => onToggle(opened.value, dayId)}
                        onNew={() => onNew(opened.value)}
                        onClose={close}
                    />
                ) : null}
            </View>
            {pair ? <StudyNote topic="tiredMuscles" style={styles.studies} /> : null}
        </StepPage>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    note: { paddingHorizontal: STEP_PADDING, paddingTop: 10, paddingBottom: 4 },
    studies: { marginHorizontal: STEP_PADDING, marginTop: 12 },
    // Down to the footer, so that a tap anywhere closes the choice.
    list: { flexGrow: 1 },
    row: { minHeight: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 4, paddingHorizontal: STEP_PADDING },
    keyRoom: { width: DAY_KEY_WIDTH },
    units: { flex: 1 },
    unit: { minHeight: 48, justifyContent: 'center' },
    rest: { ...TEXT.listItem, fontFamily: TEXT.secondary.fontFamily, color: colors.textMuted },
});

export default WeekdaysStep;
