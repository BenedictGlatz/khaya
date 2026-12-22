/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { DEFAULT_PLANNED_WEEKS, MAX_PLANNED_PHASES, PLANNED_WEEKS_LIMITS, datePlannedPhases } from '@core/calculations';
import type { GoalPhase, PlannedPhase } from '@core/calculations';
import { formatDayMonthYear } from '@core/utils/dates';
import Button from '@shared/Button';
import Card from '@shared/Card';
import IconButton from '@shared/IconButton';
import SectionHeader from '@shared/SectionHeader';
import Stepper from '@shared/Stepper';
import { PlusIcon, TrashIcon } from '@shared/icons';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import strings from './PlannedPhasesSection.i18n';
import SettingHint from '@shared/SettingHint';

const PHASES: readonly GoalPhase[] = ['cut', 'maintenance', 'bulk'];
const ICON_SIZE = 18;

/** Props of {@link PlannedPhasesSection}. */
export interface PlannedPhasesSectionProps {
    /** The phases planned after the current one, in order. */
    planned: readonly PlannedPhase[];
    /** The last day of the current phase, after which the plan starts. */
    phaseEnd: Date;
    onChange: (planned: PlannedPhase[]) => void;
}

/**
 * The phases planned after the current one (#333): each with its length in
 * weeks and the dates that follow from it, and a button per phase to add one.
 * @param props - Component props, see {@link PlannedPhasesSectionProps}
 * @returns The section
 */
const PlannedPhasesSection = ({ planned, phaseEnd, onChange }: PlannedPhasesSectionProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);

    const changeWeeks = (index: number, weeks: number): void =>
        onChange(planned.map((entry, position) => (position === index ? { ...entry, weeks } : entry)));

    return (
        <View style={settingsPageStyles.section} testID="planned-phases">
            <SectionHeader title={t('title')} />
            <Card style={styles.card}>
                <SettingHint style={styles.description}>{t('description')}</SettingHint>
                {datePlannedPhases(planned, phaseEnd, new Date()).map((entry, index) => {
                    const name = t(entry.phase);
                    return (
                        <View key={`${index}-${entry.phase}`} style={[styles.phase, index > 0 ? shared.cardRowDivider : null]}>
                            <View style={styles.line}>
                                <View style={styles.grow}>
                                    <Text style={shared.cardRowTitle}>{name}</Text>
                                    <Text style={shared.cardRowHint} testID={`planned-dates-${index}`}>
                                        {t('dates', { start: formatDayMonthYear(entry.start), end: formatDayMonthYear(entry.end) })}
                                    </Text>
                                </View>
                                <IconButton
                                    onPress={() => onChange(planned.filter((_, position) => position !== index))}
                                    accessibilityLabel={t('remove', { phase: name })}
                                    testID={`planned-remove-${index}`}
                                >
                                    <TrashIcon color={colors.textSecondary} size={ICON_SIZE} />
                                </IconButton>
                            </View>
                            <Stepper
                                value={String(entry.weeks)}
                                unit={t('weeks')}
                                onDecrease={() => changeWeeks(index, entry.weeks - 1)}
                                onIncrease={() => changeWeeks(index, entry.weeks + 1)}
                                decreaseLabel={t('less', { phase: name })}
                                increaseLabel={t('more', { phase: name })}
                                canDecrease={entry.weeks > PLANNED_WEEKS_LIMITS.min}
                                canIncrease={entry.weeks < PLANNED_WEEKS_LIMITS.max}
                                testID={`planned-weeks-${index}`}
                            />
                        </View>
                    );
                })}
                {planned.length < MAX_PLANNED_PHASES ? (
                    <View style={styles.adds}>
                        {PHASES.map(phase => (
                            <Button
                                key={phase}
                                compact
                                variant="secondary"
                                title={t(phase)}
                                icon={<PlusIcon color={colors.text} size={ICON_SIZE} />}
                                onPress={() => onChange([...planned, { phase, weeks: DEFAULT_PLANNED_WEEKS }])}
                                accessibilityHint={t('add', { phase: t(phase) })}
                                testID={`planned-add-${phase}`}
                            />
                        ))}
                    </View>
                ) : null}
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 12,
    },
    description: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    phase: {
        paddingVertical: 10,
        gap: 8,
    },
    line: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    grow: {
        flex: 1,
        gap: 2,
    },
    adds: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
});

export default PlannedPhasesSection;
