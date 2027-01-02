/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { ReactElement, ReactNode } from 'react';
import { View, StyleSheet, ScrollView, StatusBar, Platform } from 'react-native';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { versionLabel } from '@core/constants/appVersion';
import { syncAttention } from '@core/sync';
import { useSyncSnapshot } from '@shared/useSyncSnapshot';
import BottomBarSpace from '@shared/BottomBarSpace';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import ScreenHeader from '@shared/ScreenHeader';
import BackButton from '@shared/BackButton';
import { PAGE_PADDING } from '@theme/surfaces';
import SettingsMenu from '@features/settings/SettingsMenu';
import ProfileHero from '@features/settings/ProfileHero';
import { useGoalProfile } from '@shared/useGoalProfile';
import { phaseDay } from '@core/utils/phaseDates';
import menuStrings from '@features/settings/SettingsMenu/SettingsMenu.i18n';
import AiSettings from '@features/settings/AiSettings';
import GeneralSettings from '@features/settings/GeneralSettings';
import GoalSettings from '@features/settings/GoalSettings';
import DataSettings from '@features/settings/DataSettings';
import ResetSettings from '@features/settings/ResetSettings';
import HealthImportSection from '@features/settings/HealthImportSection';
import CloudSyncSection from '@features/settings/CloudSyncSection';
import AppearanceSettings from '@features/settings/AppearanceSettings';
import HomeCardsSettings from '@features/settings/HomeCardsSettings';
import ClaudeNotes from '@features/settings/ClaudeNotes';
import type { SettingsPage } from '@features/settings/settingsPages';
import { useSettings } from './useSettings';
import { useDataActions } from './useDataActions';
import strings from './SettingsScreen.i18n';
import { TOP_FADE_HEIGHT } from '@core/constants';
import TopFade from '@shared/TopFade';

// The cloud sync, the weight import and Claude work on the web app's account, so only the web app has those pages.
const HAS_WEB_PAGES = Platform.OS === 'web';

/**
 * Settings. Without a page it shows the menu of pages; with one (the route's
 * `page` param) that page: general, appearance, Start's cards, profile and goals, cloud and Claude (web only), the AI chat, data
 * and backup, or resetting data. A page opens as the same route again, so the
 * back arrow, Android's back button and the swipe back return to the menu.
 * @param props - Screen props from the navigator
 * @returns Rendered settings screen
 */
const SettingsScreen = ({ navigation, route }: RootScreenProps<'Settings'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const { t: tMenu } = useTranslations(menuStrings);
    const styles = createStyles(colors);
    const settings = useSettings();
    const dataActions = useDataActions(navigation);
    const attention = syncAttention(useSyncSnapshot());
    const page = route.params?.page;
    // What a page keeps in sight however far it is scrolled, such as where to drop a card.
    const [overlay, setOverlay] = useState<ReactNode>(null);
    // The profile card of the menu: loaded again on coming back, as the
    // profile or the goals may have changed meanwhile.
    const goalProfile = useGoalProfile();
    const { reload: reloadGoalProfile } = goalProfile;
    useFocusEffect(
        useCallback(() => {
            void reloadGoalProfile();
        }, [reloadGoalProfile]),
    );
    // The day of the phase, shown only while one runs.
    const today = phaseDay(goalProfile.range, new Date());
    const phaseDayShown = goalProfile.phase !== 'maintenance' && today.day > 0 && !today.done ? today : null;


    const openPage = (next: SettingsPage): void => {
        navigation.push('Settings', { page: next });
    };

    // The content of the page shown, or the menu without one.
    const renderContent = (): ReactElement => {
        switch (page) {
            case 'general':
                return <GeneralSettings settings={settings} />;
            case 'appearance':
                return <AppearanceSettings />;
            case 'home':
                return <HomeCardsSettings openCard={route.params?.card} onOverlay={setOverlay} />;
            case 'goals':
                return (
                    <GoalSettings
                        settings={settings}
                        profile={{
                            name: goalProfile.profile?.name ?? '',
                            weight: goalProfile.weight,
                            height: goalProfile.profile?.height ?? null,
                            phase: goalProfile.phase,
                            hasOwnGoal: goalProfile.phaseGoal !== null,
                        }}
                        onEditProfile={() => navigation.navigate('ProfileSetup')}
                    />
                );
            case 'cloud':
                return (
                    <View>
                        <CloudSyncSection />
                        <HealthImportSection origin={window.location.origin} />
                    </View>
                );
            case 'claude':
                return <ClaudeNotes />;
            case 'ai':
                return <AiSettings />;
            case 'data':
                return <DataSettings actions={dataActions} />;
            case 'reset':
                return <ResetSettings actions={dataActions} />;
            default:
                return (
                    <View style={styles.menu}>
                        <ProfileHero
                            name={goalProfile.profile?.name ?? ''}
                            phase={goalProfile.phase}
                            phaseDay={phaseDayShown}
                            calories={goalProfile.targets.calories}
                            weight={goalProfile.weight}
                            protein={goalProfile.targets.protein}
                            onEdit={() => openPage('goals')}
                        />
                        <SettingsMenu
                            onOpen={openPage}
                            showWebPages={HAS_WEB_PAGES}
                            cloudAttention={attention}
                            version={versionLabel(process.env.EXPO_PUBLIC_BUILD_ID)}
                        />
                    </View>
                );
        }
    };

    return (
        <SafeAreaView edges={TAB_SCREEN_EDGES} testID={page ? `screen-settings-${page}` : 'screen-settings'} style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <View style={styles.header}>
                <ScreenHeader
                    title={page ? tMenu(page) : t('header')}
                    // A page inside Settings says where it belongs, under its title.
                    subtitle={page ? t('header') : undefined}
                    leading={(
                        <BackButton onPress={() => navigation.goBack()} />
                    )}
                />
            </View>

            <View style={styles.scroll}>
                <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    {renderContent()}
                </ScrollView>
                {overlay}
            </View>

            <BottomBarSpace />
            {/* Content scrolled up fades out under the status bar; drawn by the screen, so it moves with a swipe. */}
            <TopFade />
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
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 16,
    },
    scroll: {
        flex: 1,
    },
    menu: {
        gap: 20,
    },
    scrollContent: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 4,
        paddingBottom: 40 + ASSISTANT_ROOM,
    },
});

export default SettingsScreen;
