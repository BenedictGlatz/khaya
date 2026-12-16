/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { versionLabel } from '@core/constants/appVersion';
import { syncAttention } from '@core/sync';
import { useSyncSnapshot } from '@shared/useSyncSnapshot';
import BottomNav, { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import type { RootScreenProps } from '@navigation/types';
import { BackIcon } from '@shared/icons';
import SettingsMenu from '@features/settings/SettingsMenu';
import menuStrings from '@features/settings/SettingsMenu/SettingsMenu.i18n';
import GeneralSettings from '@features/settings/GeneralSettings';
import GoalSettings from '@features/settings/GoalSettings';
import DataSettings from '@features/settings/DataSettings';
import ResetSettings from '@features/settings/ResetSettings';
import HealthImportSection from '@features/settings/HealthImportSection';
import CloudSyncSection from '@features/settings/CloudSyncSection';
import ClaudeNotes from '@features/settings/ClaudeNotes';
import type { SettingsPage } from '@features/settings/settingsPages';
import { useSettings } from './useSettings';
import { useDataActions } from './useDataActions';
import strings from './SettingsScreen.i18n';
import { TOP_FADE_HEIGHT } from '@core/constants';

// The cloud sync, the weight import and Claude work on the web app's account, so only the web app has those pages.
const HAS_WEB_PAGES = Platform.OS === 'web';

/**
 * Settings. Without a page it shows the menu of pages; with one (the route's
 * `page` param) that page: general, profile and goals, cloud and Claude (web only), data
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

    const handleTabPress = (tabId: TabId): void => {
        navigation.navigate('Tabs', { screen: TAB_ROUTES[tabId] });
    };

    const openPage = (next: SettingsPage): void => {
        navigation.push('Settings', { page: next });
    };

    // The content of the page shown, or the menu without one.
    const renderContent = (): ReactElement => {
        switch (page) {
            case 'general':
                return <GeneralSettings settings={settings} />;
            case 'goals':
                return <GoalSettings settings={settings} onEditProfile={() => navigation.navigate('ProfileSetup')} />;
            case 'cloud':
                return (
                    <View>
                        <CloudSyncSection />
                        <HealthImportSection origin={window.location.origin} />
                    </View>
                );
            case 'claude':
                return <ClaudeNotes />;
            case 'data':
                return <DataSettings actions={dataActions} />;
            case 'reset':
                return <ResetSettings actions={dataActions} />;
            default:
                return (
                    <SettingsMenu
                        onOpen={openPage}
                        showWebPages={HAS_WEB_PAGES}
                        cloudAttention={attention}
                        version={versionLabel(process.env.EXPO_PUBLIC_BUILD_ID)}
                    />
                );
        }
    };

    return (
        <SafeAreaView testID={page ? `screen-settings-${page}` : 'screen-settings'} style={styles.container}>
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
                <Text style={styles.headerTitle}>{page ? tMenu(page) : t('header')}</Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {renderContent()}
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
});

export default SettingsScreen;
