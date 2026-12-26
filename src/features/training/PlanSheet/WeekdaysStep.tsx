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
import UnitsMenu from './UnitsMenu';
import strings from './PlanSheet.i18n';

// With more trainings than this on a day, only the first two are named.
const NAMED_UNITS = 2;

type Weekday = typeof WEEKDAYS_FROM_MONDAY[number];

/** Props of {@link WeekdaysStep}. */
export interface WeekdaysStepProps {
    split: TrainingSplit;
    /** Adds a training to a weekday, or takes it away. */
    onToggle: (weekday: number, dayId: string) => void;
    /** Makes a new training on a weekday. */
    onNew: (weekday: number) => void;
    onBack: () => void;
    /** Closes the sheet. */
    onDone: () => void;
}

const WeekdayRow = ({ weekday, isToday, split, onToggle, onNew }: Omit<WeekdaysStepProps, 'onBack' | 'onDone'> & { weekday: Weekday; isToday: boolean }): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { ref, anchor, open, close } = useMenuAnchor();
    const units = unitsOnWeekday(split, weekday.value);
    const isRest = units.length === 0;
    const named = units.slice(0, NAMED_UNITS).map(unit => unit.name).join(', ');
    const names = units.length > NAMED_UNITS ? `${named} ${t('next', { count: units.length - NAMED_UNITS })}` : named;
    return (
        <View ref={ref} collapsable={false}>
            <Pressable
                style={styles.row}
                onPress={() => open()}
                accessibilityRole="button"
                accessibilityLabel={`${t(`common:weekdayLong_${weekday.key}`)}: ${isRest ? t('rest') : units.map(unit => unit.name).join(', ')}`}
                aria-expanded={anchor !== null}
                testID={`weekday-${weekday.key}`}
            >
                <View style={[styles.day, isRest ? styles.dayRest : null, isToday ? styles.dayToday : null]}>
                    <Text style={[styles.dayName, isRest ? styles.muted : null, isToday ? styles.dayNameToday : null]}>{t(`common:weekday_${weekday.key}`)}</Text>
                </View>
                <Text style={[styles.names, isRest ? styles.muted : null]} numberOfLines={1}>{isRest ? t('rest') : names}</Text>
                <ChooseIcon color={anchor ? colors.primaryText : colors.textMuted} />
            </Pressable>
            <UnitsMenu
                anchor={anchor}
                title={t(`common:weekdayLong_${weekday.key}`)}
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
 * The second step of a plan by weekdays: what is trained on each day of the week. A tap opens the trainings to choose from.
 * @param props - Component props, see {@link WeekdaysStepProps}
 * @returns The page
 */
const WeekdaysStep = ({ split, onToggle, onNew, onBack, onDone }: WeekdaysStepProps): ReactElement => {
    const { t } = useTranslations(strings);
    const today = fromLocalISODate(useToday()).getDay();
    return (
        <StepPage title={t('weekdays')} onBack={onBack} footer={<DoneButton title={t('finished')} onPress={onDone} testID="flow-done" />} testID="plan-flow">
            <View style={layout.rows}>
                {WEEKDAYS_FROM_MONDAY.map(weekday => <WeekdayRow key={weekday.key} weekday={weekday} isToday={weekday.value === today} split={split} onToggle={onToggle} onNew={onNew} />)}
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
    row: { height: 60, flexDirection: 'row', alignItems: 'center', gap: 14 },
    day: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, borderRadius: MIN_TOUCH_TARGET / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceLight },
    dayRest: { backgroundColor: 'transparent', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.edge },
    dayToday: { backgroundColor: colors.primary, borderWidth: 0 },
    dayName: { fontFamily: FONT_FAMILY.display600, fontSize: 17, color: colors.text },
    dayNameToday: { color: colors.onPrimary },
    names: { ...TEXT.listItem, flex: 1, color: colors.text },
    muted: { color: colors.textMuted },
});

export default WeekdaysStep;
