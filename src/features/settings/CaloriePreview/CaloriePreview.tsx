import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { FONT_FAMILY } from '@theme/typography';
import { DEFAULT_PHASE_PERCENTS } from '@core/calculations';
import type { PerPhase } from '@core/calculations';
import { useTranslations } from '@i18n/useTranslations';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import { phaseCalories } from '@features/settings/phaseSettings';
import strings from './CaloriePreview.i18n';

// The maintenance phase is shown as a share of the TDEE: 100 % plus its offset.
const FULL_PERCENT = 100;

/** Props of {@link CaloriePreview}. */
export interface CaloriePreviewProps {
    /** The user's TDEE in kcal. */
    tdee: number;
    /** The stored percents of each phase. */
    phasePercents: PerPhase<number>;
}

/**
 * The day's calorie target in each phase, worked out from the stored percents.
 * @param props - Component props, see {@link CaloriePreviewProps}
 * @returns The rendered preview
 */
const CaloriePreview = ({ tdee, phasePercents }: CaloriePreviewProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);

    const maintenancePercent = DEFAULT_PHASE_PERCENTS.maintenance;
    const rows = [
        { key: 'tdee', label: t('baseTdee'), description: t('baseTdeeDescription'), calories: tdee, color: colors.text },
        {
            key: 'bulk',
            label: t('bulkTarget'),
            description: t('bulkTargetDescription', { percent: phasePercents.bulk }),
            calories: phaseCalories(tdee, phasePercents.bulk).total,
            color: colors.success,
        },
        {
            key: 'maintenance',
            label: t('maintenanceTarget'),
            description: t('maintenanceTargetDescription', { percent: FULL_PERCENT + maintenancePercent }),
            calories: phaseCalories(tdee, maintenancePercent).total,
            color: colors.primaryText,
        },
        {
            key: 'cut',
            label: t('cutTarget'),
            description: t('cutTargetDescription', { percent: phasePercents.cut }),
            calories: phaseCalories(tdee, phasePercents.cut).total,
            color: colors.error,
        },
    ];

    return (
        <View style={styles.container}>
            <Text style={shared.sectionTitle}>{t('title')}</Text>
            {rows.map(row => (
                <View key={row.key} style={shared.settingItem}>
                    <View style={shared.settingText}>
                        <Text style={shared.settingLabel}>{row.label}</Text>
                        <Text style={shared.settingDescription}>{row.description}</Text>
                    </View>
                    <Text style={[shared.settingLabel, styles.calories, { color: row.color }]}>
                        {row.calories} {t('common:kcal')}
                    </Text>
                </View>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 16,
    },
    calories: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 18,
    },
});

export default CaloriePreview;
