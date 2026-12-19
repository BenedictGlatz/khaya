/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { DEFAULT_PHASE_PERCENTS } from '@core/calculations';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import PhaseCard from '@features/settings/PhaseCard';
import CaloriePreview from '@features/settings/CaloriePreview';
import type { AdjustablePhase } from '@features/settings/phaseSettings';
import type { SettingsState } from '@features/settings/SettingsScreen/useSettings';
import strings from './GoalSettings.i18n';

// Maintenance is shown as a share of the TDEE: 100 % plus its fixed offset.
const FULL_PERCENT = 100;
const ADJUSTABLE_PHASES: AdjustablePhase[] = ['bulk', 'cut'];

/** Props of {@link GoalSettings}. */
export interface GoalSettingsProps {
    /** The stored settings, for the phase adjustments and the TDEE. */
    settings: SettingsState;
    /** Opens the profile form. */
    onEditProfile: () => void;
}

/**
 * The profile and goals page: the link to the profile, the bulk and cut
 * adjustments, maintenance, and the calorie preview.
 * @param props - Component props, see {@link GoalSettingsProps}
 * @returns The rendered page
 */
const GoalSettings = ({ settings, onEditProfile }: GoalSettingsProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);

    return (
        <View>
            <View style={shared.section}>
                <Text style={shared.sectionTitle}>{t('profile')}</Text>
                <TouchableOpacity style={shared.settingButton} onPress={onEditProfile}>
                    <Text style={shared.settingButtonText}>{t('editProfile')}</Text>
                </TouchableOpacity>
            </View>

            <View style={shared.section}>
                <Text style={shared.sectionTitle}>{t('calorieGoalAdjustments')}</Text>
                {ADJUSTABLE_PHASES.map(phase => (
                    <PhaseCard
                        key={phase}
                        phase={phase}
                        percentText={settings.percentTexts[phase]}
                        storedPercent={settings.phasePercents[phase]}
                        rangeText={settings.rangeTexts[phase]}
                        tdee={settings.tdee}
                        onPercentTextChange={text => settings.setPercentText(phase, text)}
                        onPercentCommit={input => { void settings.commitPercent(phase, input); }}
                        onRangeTextChange={text => settings.setRangeText(phase, text)}
                        onRangeCommit={text => { void settings.commitRange(phase, text); }}
                    />
                ))}
                <View style={shared.settingItem}>
                    <View style={styles.flexOne}>
                        <Text style={shared.settingLabel}>{t('maintenance')}</Text>
                        <Text style={shared.settingDescription}>
                            {t('maintenanceDescription', { percent: FULL_PERCENT + DEFAULT_PHASE_PERCENTS.maintenance })}
                        </Text>
                    </View>
                </View>
                {settings.tdee !== null ? (
                    <CaloriePreview tdee={settings.tdee} phasePercents={settings.phasePercents} />
                ) : null}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    flexOne: {
        flex: 1,
    },
});

export default GoalSettings;
