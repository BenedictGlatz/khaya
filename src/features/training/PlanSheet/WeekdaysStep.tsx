/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MAX_UNITS_PER_DAY, unitsOnWeekday } from '@core/training';
import type { TrainingSplit } from '@core/training';
import { fromLocalISODate } from '@core/utils/dates';
import { WEEKDAYS_FROM_MONDAY } from '@shared/DayChips';
import { useToday } from '@shared/useToday';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import HintNote from '../HintNote';
import { useMenuAnchor } from '../PopupMenu';
import { ChooseIcon } from '../TrainingIcons';
import DoneButton from './DoneButton';
import StepPage, { STEP_PADDING } from './StepPage';
import TrainingLink from './TrainingLink';
import UnitsMenu from './UnitsMenu';
import strings from './PlanSheet.i18n';

type Weekday = typeof WEEKDAYS_FROM_MONDAY[number];

/** Props of {@link WeekdaysStep}. */
export interface WeekdaysStepProps {
    split: TrainingSplit;
    /** Opens a training. */
    onOpen: (dayId: string) => void;
    /** Adds a training to a weekday, or takes it away. */
    onToggle: (weekday: number, dayId: string) => void;
    /** Makes a new training on a weekday. */
    onNew: (weekday: number) => void;
    /** Closes the sheet. */
    onDone: () => void;
}

interface RowProps extends Pick<WeekdaysStepProps, 'split' | 'onOpen' | 'onToggle' | 'onNew'> {
    weekday: Weekday;
    isToday: boolean;
}

const WeekdayRow = ({ weekday, isToday, split, onOpen, onToggle, onNew }: RowProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { ref, anchor, open, close } = useMenuAnchor();
    const units = unitsOnWeekday(split, weekday.value);
    const isRest = units.length === 0;
    const dayName = t(`common:weekdayLong_${weekday.key}`);
    return (
        <View ref={ref} collapsable={false} style={styles.row}>
            <View style={[styles.day, isRest ? styles.dayRest : null, isToday ? styles.dayToday : null]} aria-hidden>
                <Text style={[styles.dayName, isRest ? styles.muted : null, isToday ? styles.dayNameToday : null]}>{t(`common:weekday_${weekday.key}`)}</Text>
            </View>
            <View style={styles.units}>
                {units.map((unit, index) => (
                    <Pressable key={unit.id} style={styles.unit} onPress={() => onOpen(unit.id)} accessibilityRole="button" accessibilityLabel={`${dayName}: ${unit.name}`} testID={`weekday-${weekday.key}-${index + 1}`}>
                        <TrainingLink day={unit} />
                    </Pressable>
                ))}
                {/* Nothing to open: there a tap chooses a training too. Out of the way of the button beside it, which says so. */}
                {isRest ? <Pressable style={styles.unit} onPress={() => open()} tabIndex={-1} accessible={false} testID={`weekday-${weekday.key}-rest`}><Text style={[styles.rest, styles.muted]}>{t('rest')}</Text></Pressable> : null}
            </View>
            <Pressable
                style={styles.choose}
                onPress={() => open()}
                accessibilityRole="button"
                accessibilityLabel={t('chooseUnits', { day: dayName, names: isRest ? t('rest') : units.map(unit => unit.name).join(', ') })}
                aria-expanded={anchor !== null}
                testID={`weekday-${weekday.key}`}
            >
                <ChooseIcon color={anchor ? colors.primaryText : colors.textMuted} />
            </Pressable>
            <UnitsMenu
                anchor={anchor}
                title={dayName}
                days={split.days}
                chosen={units.map(unit => unit.id)}
                canBeEmpty
                onToggle={dayId => onToggle(weekday.value, dayId)}
                onNew={() => onNew(weekday.value)}
                onClose={close}
            />
        </View>
    );
};

/**
 * The view "Ablauf" of a plan by weekdays: what is trained on each day of the week. A tap on a training opens it, the arrows beside
 * it choose the day's trainings. Those without a weekday come below, or they could not be opened any more.
 * @param props - Component props, see {@link WeekdaysStepProps}
 * @returns The page
 */
const WeekdaysStep = ({ split, onOpen, onToggle, onNew, onDone }: WeekdaysStepProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const today = fromLocalISODate(useToday()).getDay();
    const unplaced = split.days.filter(({ weekdays }) => !weekdays?.length);
    return (
        <StepPage footer={<DoneButton title={t('finished')} onPress={onDone} testID="flow-done" />} testID="plan-flow">
            <View style={layout.rows}>
                {WEEKDAYS_FROM_MONDAY.map(weekday => <WeekdayRow key={weekday.key} weekday={weekday} isToday={weekday.value === today} split={split} onOpen={onOpen} onToggle={onToggle} onNew={onNew} />)}
                {unplaced.length > 0 ? (
                    <View style={styles.unplaced} testID="weekday-none">
                        <Text style={styles.unplacedTitle} accessibilityRole="header">{t('noWeekday')}</Text>
                        {unplaced.map((unit, index) => (
                            <Pressable key={unit.id} style={styles.unit} onPress={() => onOpen(unit.id)} accessibilityRole="button" accessibilityLabel={unit.name} testID={`weekday-none-${index + 1}`}>
                                <TrainingLink day={unit} />
                            </Pressable>
                        ))}
                    </View>
                ) : null}
                <View style={layout.hint}><HintNote testID="plan-limit-hint">{t('limitHint', { max: MAX_UNITS_PER_DAY })}</HintNote></View>
            </View>
        </StepPage>
    );
};

const layout = StyleSheet.create({
    rows: { paddingHorizontal: STEP_PADDING, paddingTop: 4 },
    hint: { paddingTop: 14 },
});

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 4 },
    day: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, borderRadius: MIN_TOUCH_TARGET / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceLight },
    dayRest: { backgroundColor: 'transparent', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.edge },
    dayToday: { backgroundColor: colors.primary, borderWidth: 0 },
    dayName: { fontFamily: FONT_FAMILY.display600, fontSize: 17, color: colors.text },
    dayNameToday: { color: colors.onPrimary },
    units: { flex: 1 },
    unit: { minHeight: 48, justifyContent: 'center' },
    rest: { ...TEXT.listItem, fontFamily: FONT_FAMILY.body600 },
    choose: { width: MIN_TOUCH_TARGET, minHeight: MIN_TOUCH_TARGET, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
    // In line with the names above.
    unplaced: { paddingTop: 12, paddingLeft: MIN_TOUCH_TARGET + 14 },
    unplacedTitle: { ...TEXT.label, color: colors.textMuted },
    muted: { color: colors.textMuted },
});

export default WeekdaysStep;
