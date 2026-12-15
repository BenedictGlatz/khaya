/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { DEFAULT_PHASE_PERCENTS } from '@core/calculations';
import { versionLabel } from '@core/constants/appVersion';
import BottomNav, { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import type { RootScreenProps } from '@navigation/types';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import { BackIcon } from '@shared/icons';
import WeekStartPicker from '@features/settings/WeekStartPicker';
import PhaseCard from '@features/settings/PhaseCard';
import CaloriePreview from '@features/settings/CaloriePreview';
import LanguagePicker from '@features/settings/LanguagePicker';
import SettingToggleRow from '@features/settings/SettingToggleRow';
import HealthImportSection from '@features/settings/HealthImportSection';
import CloudSyncSection from '@features/settings/CloudSyncSection';
import type { AdjustablePhase } from '@features/settings/phaseSettings';
import { useSettings } from './useSettings';
import { useDataActions } from './useDataActions';
import strings from './SettingsScreen.i18n';
import { TOP_FADE_HEIGHT } from '@core/constants';

// Maintenance is shown as a share of the TDEE: 100 % plus its fixed offset.
const FULL_PERCENT = 100;
const ADJUSTABLE_PHASES: AdjustablePhase[] = ['bulk', 'cut'];

/**
 * Settings: the profile link, the planner week, the bulk and cut adjustments
 * with a calorie preview, theme, language, notifications, the Apple Health
 * import (web only), the data actions
 * (sample data, export, restore, clear all) and the app version.
 * @param props - Screen props from the navigator
 * @returns Rendered settings screen
 */
const SettingsScreen = ({ navigation }: RootScreenProps<'Settings'>): ReactElement => {
    const { colors, isDarkMode, setDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors);
    const styles = createStyles(colors);
    const settings = useSettings();
    const dataActions = useDataActions(navigation);

    const handleTabPress = (tabId: TabId): void => {
        navigation.navigate('Tabs', { screen: TAB_ROUTES[tabId] });
    };

    return (
        <SafeAreaView testID="screen-settings" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                    accessibilityRole="button"
                    accessibilityLabel={t('back')}
                >
                    <BackIcon color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t('header')}</Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={shared.section}>
                    <Text style={shared.sectionTitle}>{t('profile')}</Text>
                    <TouchableOpacity style={shared.settingButton} onPress={() => navigation.navigate('ProfileSetup')}>
                        <Text style={shared.settingButtonText}>{t('editProfile')}</Text>
                    </TouchableOpacity>
                </View>

                <View style={shared.section}>
                    <Text style={shared.sectionTitle}>{t('planner')}</Text>
                    <WeekStartPicker value={settings.weekStartDay} onChange={settings.setWeekStartDay} />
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

                <View style={shared.section}>
                    <Text style={shared.sectionTitle}>{t('appearance')}</Text>
                    <SettingToggleRow
                        label={t('darkMode')}
                        testID="settings-dark-mode"
                        description={t('darkModeDescription')}
                        value={isDarkMode}
                        onValueChange={setDarkMode}
                    />
                </View>

                <View style={shared.section}>
                    <Text style={shared.sectionTitle}>{t('language')}</Text>
                    <LanguagePicker />
                </View>

                <View style={shared.section}>
                    <Text style={shared.sectionTitle}>{t('notifications')}</Text>
                    <SettingToggleRow
                        label={t('pushNotifications')}
                        description={t('pushNotificationsDescription')}
                        value={settings.notifications}
                        onValueChange={settings.setNotifications}
                    />
                </View>

                {/* The weight import runs through the web app's server, so only the web app offers it. */}
                {Platform.OS === 'web' ? <CloudSyncSection /> : null}
                {Platform.OS === 'web' ? <HealthImportSection origin={window.location.origin} /> : null}

                <View style={shared.section}>
                    <Text style={shared.sectionTitle}>{t('data')}</Text>
                    <TouchableOpacity testID="settings-seed" style={shared.settingButton} onPress={() => { void dataActions.seedSampleData(); }}>
                        <Text style={shared.settingButtonText}>{t('seedSampleData')}</Text>
                    </TouchableOpacity>
                    <Text style={[shared.settingDescription, styles.seedDescription]}>{t('seedDescription')}</Text>

                    <TouchableOpacity
                        testID="settings-export-data"
                        style={[shared.settingButton, styles.exportButton]}
                        onPress={() => { void dataActions.exportData(); }}
                    >
                        <Text style={shared.settingButtonText}>{t('exportData')}</Text>
                    </TouchableOpacity>
                    <Text style={[shared.settingDescription, styles.seedDescription]}>{t('exportDescription')}</Text>

                    <TouchableOpacity
                        testID="settings-restore-data"
                        style={[shared.settingButton, styles.exportButton]}
                        onPress={() => { void dataActions.restoreData(); }}
                    >
                        <Text style={shared.settingButtonText}>{t('restoreData')}</Text>
                    </TouchableOpacity>
                    <Text style={[shared.settingDescription, styles.seedDescription]}>{t('restoreDescription')}</Text>
                    <TouchableOpacity
                        testID="settings-clear-all-data"
                        style={[shared.settingButton, styles.dangerButton]}
                        onPress={dataActions.clearData}
                    >
                        <Text style={[shared.settingButtonText, styles.dangerButtonText]}>{t('clearAllData')}</Text>
                    </TouchableOpacity>
                </View>

                <View style={shared.section}>
                    <Text style={shared.sectionTitle}>{t('about')}</Text>
                    <View style={shared.settingItem}>
                        <Text style={styles.aboutLabel}>{t('version')}</Text>
                        <Text style={styles.aboutValue}>{versionLabel(process.env.EXPO_PUBLIC_BUILD_ID)}</Text>
                    </View>
                </View>
            </ScrollView>

            <BottomNav activeTab="home" onTabPress={handleTabPress} />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: {
        flex: 1,
        paddingTop: TOP_FADE_HEIGHT,
        backgroundColor: colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: colors.text,
    },
    headerSpacer: {
        width: 40,
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    flexOne: {
        flex: 1,
    },
    seedDescription: {
        marginTop: 8,
        paddingHorizontal: 16,
    },
    exportButton: {
        marginTop: 16,
    },
    dangerButton: {
        borderWidth: 1,
        borderColor: colors.error,
    },
    dangerButtonText: {
        color: colors.error,
    },
    aboutLabel: {
        fontSize: 16,
        color: colors.text,
    },
    aboutValue: {
        fontSize: 16,
        color: colors.textSecondary,
    },
});

export default SettingsScreen;
