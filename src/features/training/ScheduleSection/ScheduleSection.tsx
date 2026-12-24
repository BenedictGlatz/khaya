/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cycleLength } from '@core/training';
import type { TrainingSplit } from '@core/training';
import SegmentedControl from '@shared/SegmentedControl';
import SettingHint from '@shared/SettingHint';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './ScheduleSection.i18n';

/** Props of {@link ScheduleSection}. */
export interface ScheduleSectionProps {
    split: TrainingSplit;
    onChange: (rhythm: boolean) => void;
}

/**
 * Whether a plan's days belong to weekdays or follow one another in a rhythm (ADR 0059), and the rhythm in a line.
 * @param props - Component props, see {@link ScheduleSectionProps}
 * @returns The section
 */
const ScheduleSection = ({ split, onChange }: ScheduleSectionProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const steps = split.days.flatMap(({ name, restAfter = 0 }) => {
        if (restAfter === 0) return [name];
        return [name, restAfter === 1 ? t('rest') : t('restDays', { count: restAfter })];
    });
    return (
        <View style={styles.section}>
            <SegmentedControl
                stretch
                options={[{ value: 'weekdays', label: t('weekdays'), testID: 'schedule-weekdays' }, { value: 'rhythm', label: t('rhythm'), testID: 'schedule-rhythm' }]}
                selected={split.rhythm ? 'rhythm' : 'weekdays'}
                onSelect={value => onChange(value === 'rhythm')}
            />
            {split.rhythm ? <Text style={styles.steps} testID="schedule-steps">{steps.join(' → ')}. {t('every', { count: cycleLength(split) })}</Text> : null}
            <SettingHint style={styles.hint}>{t(split.rhythm ? 'rhythmHint' : 'weekdaysHint')}</SettingHint>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    section: { gap: 8 },
    steps: { ...TEXT.secondary, color: colors.text },
    hint: { ...TEXT.label, color: colors.textMuted },
});

export default ScheduleSection;
