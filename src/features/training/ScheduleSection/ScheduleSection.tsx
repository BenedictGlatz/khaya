/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { cycleLength, rhythmStepOn, rhythmSteps } from '@core/training';
import type { RhythmStep, TrainingSplit } from '@core/training';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import SegmentedControl from '@shared/SegmentedControl';
import SettingHint from '@shared/SettingHint';
import { useToday } from '@shared/useToday';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './ScheduleSection.i18n';

/** Props of {@link ScheduleSection}. */
export interface ScheduleSectionProps {
    split: TrainingSplit;
    onChange: (rhythm: boolean) => void;
    /** Makes a step of the rhythm today's. */
    onToday: (step: RhythmStep) => void;
}

/**
 * Whether a plan's days belong to weekdays or follow one another in a rhythm (ADR 0059). The rhythm is a row
 * of chips, today's filled; a tap on another makes that one today's (ADR 0061).
 * @param props - Component props, see {@link ScheduleSectionProps}
 * @returns The section
 */
const ScheduleSection = ({ split, onChange, onToday }: ScheduleSectionProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const todays = rhythmStepOn(split, useToday());
    return (
        <View style={styles.section}>
            <SegmentedControl
                stretch
                options={[{ value: 'weekdays', label: t('weekdays'), testID: 'schedule-weekdays' }, { value: 'rhythm', label: t('rhythm'), testID: 'schedule-rhythm' }]}
                selected={split.rhythm ? 'rhythm' : 'weekdays'}
                onSelect={value => onChange(value === 'rhythm')}
            />
            {split.rhythm ? (
                <>
                    <Text style={styles.text} testID="schedule-today">
                        {t('today', { name: todays?.rest === 0 ? todays.day.name : t('rest') })} {t('every', { count: cycleLength(split) })}
                    </Text>
                    <View style={styles.steps} accessibilityRole="radiogroup">
                        {rhythmSteps(split).map((step, index) => {
                            const isToday = step.day.id === todays?.day.id && step.rest === todays.rest;
                            return (
                                <TouchableOpacity
                                    key={`${step.day.id}-${step.rest}`}
                                    style={[styles.step, isToday ? styles.stepToday : null]}
                                    onPress={isToday ? undefined : withTapFeedback(() => onToday(step))}
                                    accessibilityRole="radio"
                                    accessibilityState={{ selected: isToday }}
                                    testID={`schedule-step-${index + 1}`}
                                >
                                    <Text style={[styles.stepText, step.rest > 0 ? styles.stepRest : null, isToday ? styles.stepTextToday : null]}>
                                        {step.rest === 0 ? step.day.name : t('rest')}
                                    </Text>
                                    {isToday ? null : <HapticTap />}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </>
            ) : null}
            <SettingHint style={styles.hint}>{t(split.rhythm ? 'rhythmHint' : 'weekdaysHint')}</SettingHint>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    section: { gap: 8 },
    text: { ...TEXT.secondary, color: colors.text },
    steps: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    step: {
        minHeight: MIN_TOUCH_TARGET,
        justifyContent: 'center',
        paddingHorizontal: 14,
        borderRadius: MIN_TOUCH_TARGET / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.line,
    },
    stepToday: { backgroundColor: colors.primary, borderColor: colors.primary },
    stepText: { ...TEXT.secondary, color: colors.text },
    stepRest: { color: colors.textMuted },
    stepTextToday: { color: colors.onPrimary },
    hint: { ...TEXT.label, color: colors.textMuted },
});

export default ScheduleSection;
