/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { DEFAULT_PHASE_PERCENTS } from '@core/calculations';
import type { GoalPhase, PerPhase } from '@core/calculations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import { phaseCalories } from '@features/settings/phaseSettings';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import strings from './CaloriePreview.i18n';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';

// The maintenance phase is shown as a share of the TDEE: 100 % plus its offset.
const FULL_PERCENT = 100;

/** Props of {@link CaloriePreview}. */
export interface CaloriePreviewProps {
    /** The user's TDEE in kcal. */
    tdee: number;
    /** The stored percents of each phase. */
    phasePercents: PerPhase<number>;
    /** The phase the user is in, marked in the accent. */
    activePhase: GoalPhase;
}

/**
 * The day's calorie target in each phase (#243), worked out from the stored
 * percents: the TDEE, then bulk, maintenance and cut, the active one in the
 * accent, all in one card.
 * @param props - Component props, see {@link CaloriePreviewProps}
 * @returns The rendered preview
 */
const CaloriePreview = ({ tdee, phasePercents, activePhase }: CaloriePreviewProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);

    const maintenancePercent = DEFAULT_PHASE_PERCENTS.maintenance;
    const rows: { key: string; phase: GoalPhase | null; label: string; description: string; calories: number }[] = [
        { key: 'tdee', phase: null, label: t('baseTdee'), description: t('baseTdeeDescription'), calories: tdee },
        {
            key: 'bulk',
            phase: 'bulk',
            label: t('bulkTarget'),
            description: t('bulkTargetDescription', { percent: phasePercents.bulk }),
            calories: phaseCalories(tdee, phasePercents.bulk).total,
        },
        {
            key: 'maintenance',
            phase: 'maintenance',
            label: t('maintenanceTarget'),
            description: t('maintenanceTargetDescription', { percent: FULL_PERCENT + maintenancePercent }),
            calories: phaseCalories(tdee, maintenancePercent).total,
        },
        {
            key: 'cut',
            phase: 'cut',
            label: t('cutTarget'),
            description: t('cutTargetDescription', { percent: Math.abs(phasePercents.cut) }),
            calories: phaseCalories(tdee, phasePercents.cut).total,
        },
    ];

    return (
        <View style={settingsPageStyles.section}>
            <SectionHeader title={t('title')} />
            <Card style={settingsPageStyles.rowsCard}>
                {rows.map((row, index) => {
                    const isActive = row.phase === activePhase;
                    return (
                        <View key={row.key} style={[shared.cardRow, shared.cardRowInline, index > 0 ? shared.cardRowDivider : null]} testID={`calorie-preview-${row.key}`}>
                            <View style={shared.cardRowText}>
                                <Text style={[shared.cardRowTitle, isActive ? styles.active : null]}>
                                    {isActive ? t('activeLabel', { label: row.label }) : row.label}
                                </Text>
                                {/* What the TDEE is gets explained; the percents of a phase are figures and stay. */}
                                {row.phase === null
                                    ? <SettingHint style={shared.cardRowHint}>{row.description}</SettingHint>
                                    : <Text style={shared.cardRowHint}>{row.description}</Text>}
                            </View>
                            <Text style={[styles.calories, isActive ? styles.active : null]}>{row.calories.toLocaleString(i18n.language)}</Text>
                        </View>
                    );
                })}
                <StudyNote topic="energy" style={styles.study} />
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    calories: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 20,
        color: colors.text,
    },
    study: {
        marginBottom: 14,
    },
    active: {
        color: colors.primaryText,
    },
});

export default CaloriePreview;
