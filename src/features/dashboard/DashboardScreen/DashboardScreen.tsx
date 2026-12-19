/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, PAGE_PADDING, SECTION_GAP, smallSurface } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { toLocalISODate } from '@core/utils/dates';
import type { RootScreenProps } from '@navigation/types';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import PhaseIndicator from '@features/dashboard/PhaseIndicator';
import WeightHistory from '@features/dashboard/WeightHistory';
import TodayCard, { useTodayNutrition } from '@features/dashboard/TodayCard';
import { SettingsIcon } from '@features/dashboard/DashboardIcons';
import SyncButton from '@features/dashboard/SyncButton';
import { greetingKey } from '@features/dashboard/greeting';
import { useDashboardProfile } from './useDashboardProfile';
import strings from './DashboardScreen.i18n';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { syncAttention } from '@core/sync';
import { useSyncSnapshot } from '@shared/useSyncSnapshot';

/**
 * The home screen: a greeting, the goal phase, today's meals and what has been
 * eaten, and the weight history. Pulling down reloads everything.
 * @param props - Screen props from the navigator
 * @returns Rendered dashboard screen
 */
const DashboardScreen = ({ navigation }: RootScreenProps<'Dashboard'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [refreshing, setRefreshing] = useState(false);

    const dashboard = useDashboardProfile();
    // A dot on the gear only when the cloud sync needs attention (#154): red when only
    // the user can fix it, amber when changes wait because the last attempt failed.
    const attention = syncAttention(useSyncSnapshot());
    const settingsLabel = { none: t('openSettings'), waiting: t('syncWaiting'), action: t('syncAction') }[attention];
    const { reload: reloadProfile } = dashboard;

    // The local calendar day the screen opened on.
    const [today] = useState(() => toLocalISODate(new Date()));
    const todayNutrition = useTodayNutrition(today);
    const { reload: reloadToday } = todayNutrition;
    // What Start counts as eaten: the ticked meals, or the whole plan when the
    // user ticks only at the end of the week (Settings → General, #245).
    const eaten = dashboard.countsPlanned ? todayNutrition.planned : todayNutrition.consumed;

    useLoadWhenShown(
        useCallback(() => {
            void reloadProfile();
            void reloadToday();
        }, [reloadProfile, reloadToday]),
    );

    const handleRefresh = async (): Promise<void> => {
        setRefreshing(true);
        await Promise.all([reloadProfile(), reloadToday()]);
        setRefreshing(false);
    };


    return (
        <SafeAreaView testID="screen-dashboard" edges={TAB_SCREEN_EDGES} style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primaryText} />}
            >
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>{t(greetingKey(new Date().getHours()))},</Text>
                        <Text style={styles.userName}>{dashboard.profile?.name || t('fallbackName')}</Text>
                    </View>
                    <View style={styles.headerButtons}>
                        <SyncButton />
                        <TouchableOpacity
                            style={styles.settingsButton}
                            onPress={() => navigation.navigate('Settings')}
                            accessibilityRole="button"
                            accessibilityLabel={settingsLabel}
                            testID="dashboard-settings"
                        >
                            <SettingsIcon color={colors.textSecondary} />
                            {attention === 'none' ? null : (
                                <View
                                    testID={`dashboard-sync-dot-${attention}`}
                                    style={[styles.syncDot, { backgroundColor: attention === 'action' ? colors.error : colors.warning }]}
                                />
                            )}
                        </TouchableOpacity>
                    </View>
                </View>

                <PhaseIndicator
                    phase={dashboard.phase}
                    range={dashboard.range}
                    onPhaseChange={dashboard.setPhase}
                    caloriesFor={dashboard.caloriesFor}
                    onStartDateChange={dashboard.setPhaseStart}
                    onEndDateChange={dashboard.setPhaseEnd}
                />

                <TodayCard
                    nextMeal={todayNutrition.nextMeal}
                    consumed={eaten}
                    countsPlanned={dashboard.countsPlanned}
                    targets={dashboard.targets}
                    calorieTolerance={dashboard.calorieTolerance}
                    onOpenPlanner={() => navigation.navigate('Diet')}
                    hasPlan={todayNutrition.entries.length > 0}
                    isLoading={todayNutrition.isLoading}
                    onToggleMeal={entryId => { void todayNutrition.toggleEntry(entryId); }}
                />

                <WeightHistory initialWeight={dashboard.weight ?? 0} />
            </ScrollView>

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
    scroll: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 20,
        gap: SECTION_GAP,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    greeting: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 15,
        color: colors.textSecondary,
    },
    userName: {
        ...TEXT.pageTitle,
        color: colors.text,
        marginTop: 2,
    },
    // Sync now, then the settings gear, side by side on the right.
    headerButtons: {
        flexDirection: 'row',
        gap: 8,
    },
    // A round button with a thin rim, like the sync button beside it.
    settingsButton: {
        ...smallSurface(colors),
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        borderRadius: MIN_TOUCH_TARGET / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    // Top right on the gear's button, ringed in the button's colour so it stands apart.
    syncDot: {
        position: 'absolute',
        top: 4,
        right: 4,
        width: 10,
        height: 10,
        borderRadius: 5,
        borderWidth: 2,
        borderColor: colors.surfaceLight,
    },
});

export default DashboardScreen;
