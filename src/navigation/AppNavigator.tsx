/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState, useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { NavigationContainer, StackActions, useNavigationContainerRef } from '@react-navigation/native';
import type { NavigationState } from '@react-navigation/native';
import { View, ActivityIndicator, Platform, StyleSheet } from 'react-native';

import WelcomeScreen from '@features/profile/WelcomeScreen';
import ProfileSetupScreen from '@features/profile/ProfileSetupScreen';
import CardSetupScreen from '@features/settings/CardSetupScreen';
import SettingsScreen from '@features/settings/SettingsScreen';
import WeightLogScreen from '@features/dashboard/WeightLogScreen';
import TrainingCalendarScreen from '@features/training/TrainingCalendarScreen';
import ExercisesScreen from '@features/training/ExercisesScreen';
import CartScreen from '@features/cart/CartScreen';
import WeeklySetsScreen from '@features/training/WeeklySetsScreen';
import WorkoutScreen from '@features/training/WorkoutScreen';
import PointsScreen from '@features/tree/PointsScreen';
import AssistantProvider from '@features/assistant/AssistantProvider';
import ConversationScreen from '@features/assistant/ConversationScreen';
import { setSoundsOn } from '@core/sound';
import { toEditableSettings } from '@features/settings/phaseSettings';
import TabsNavigator from './TabsNavigator';
import BottomBar from './BottomBar';
import AssistantOnBar from './AssistantOnBar';
import { barPlaceOf } from './barPlace';
import type { BarPlace } from './barPlace';
import type { TabsNavigation } from './openTab';
import type { RootStackParamList } from './types';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { loadUserProfile } from '@core/storage';
import { startDayPoints } from '@core/dayPoints';
import { onSyncedDataChange, startCloudSync } from '@core/sync';
import FirstSyncPrompt from '@features/sync/FirstSyncPrompt';
import { createLogger } from '@core/logger';
import { useReducedMotion } from '@shared/useReducedMotion';
import { reloadSettingInfo } from '@shared/useSettingInfo';
import { RootStack, rootNavigatorProps, rootScreenOptions } from './rootStack';
import { TreePage } from './treePage';

const logger = createLogger('Navigation');

/**
 * Root navigation stack: the welcome and profile screens, the tab pager
 * (`TabsNavigator`) and the settings. Starts on the tabs when a profile exists.
 *
 * It also runs the cloud sync (web only). When a sync pulled data from the
 * account, every screen is mounted afresh so it shows that data, on the screen
 * the user was on; when the account's data replaced this device's, the app
 * starts over as if just opened.
 * @returns Rendered navigation container with screen stack
 */
const AppNavigator = (): ReactElement => {
    const { colors } = useTheme();
    const reducedMotion = useReducedMotion();
    // The welcome screen and the tabs are where the app starts; everything opened from them slides in.
    const still = rootScreenOptions(colors.background, false);
    const styles = createStyles(colors);
    const [isLoading, setIsLoading] = useState(true);
    const [hasProfile, setHasProfile] = useState(false);
    // Bumped after a sync changed the data: a new key mounts every screen afresh.
    const [dataVersion, setDataVersion] = useState(0);
    // Where the user is, so the fresh screens open in the same place.
    const navigationState = useRef<NavigationState | undefined>(undefined);

    const navigation = useNavigationContainerRef<RootStackParamList>();
    const [barPlace, setBarPlace] = useState<BarPlace>('hidden');
    const rootNavigation: TabsNavigation = {
        popTo: (name, params) => navigation.dispatch(StackActions.popTo(name, params)),
    };

    useEffect(() => startCloudSync(), []);
    // Afresh after a sync, which may have brought something of the day.
    useEffect(() => startDayPoints(), [dataVersion]);
    // Read ahead, so the settings show the right texts from their first frame; again after a sync.
    useEffect(() => { void reloadSettingInfo(); }, [dataVersion]);
    // The same for the sounds, which the user can turn off.
    useEffect(() => {
        loadUserProfile()
            .then(profile => {
                const { appSounds, chameleonSounds } = toEditableSettings(profile?.settings);
                setSoundsOn('app', appSounds);
                setSoundsOn('chameleon', chameleonSounds);
            })
            .catch((error: unknown) => logger.error('Reading the sound setting failed:', error));
    }, [dataVersion]);

    useEffect(() => onSyncedDataChange(({ replaced }) => {
        const remount = async (): Promise<void> => {
            if (replaced) {
                // Everything changed: start over on the tabs, or the welcome screen without a profile.
                navigationState.current = undefined;
                const profile = await loadUserProfile();
                setHasProfile(!!profile && !!profile.name);
            }
            setDataVersion(version => version + 1);
        };
        remount().catch((error: unknown) => logger.error('Reloading after a sync failed:', error));
    }), []);

    useEffect(() => {
        const checkProfile = async () => {
            try {
                const profile = await loadUserProfile();
                setHasProfile(!!profile && !!profile.name);
            } catch (error) {
                logger.error('Error checking profile:', error);
            } finally {
                setIsLoading(false);
            }
        };

        checkProfile();
    }, []);

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primaryText} />
            </View>
        );
    }

    return (
        // Around the pages and the bar, and outside the key: what the chameleon does outlives the reload after its own changes.
        <AssistantProvider>
            <NavigationContainer
                key={dataVersion}
                ref={navigation}
                initialState={navigationState.current}
                onReady={() => {
                    setBarPlace(barPlaceOf(navigation.getRootState()));
                }}
                onStateChange={state => {
                    navigationState.current = state;
                    setBarPlace(barPlaceOf(state));
                }}
            >
                <RootStack.Navigator
                    {...rootNavigatorProps}
                    initialRouteName={hasProfile ? 'Tabs' : 'Welcome'}
                    screenOptions={rootScreenOptions(colors.background, !reducedMotion)}
                >
                    <RootStack.Screen
                        name="Welcome"
                        options={still}
                        component={WelcomeScreen}
                    />
                    <RootStack.Screen
                        name="ProfileSetup"
                        component={ProfileSetupScreen}
                    />
                    <RootStack.Screen
                        name="CardSetup"
                        component={CardSetupScreen}
                    />
                    <RootStack.Screen
                        name="Tabs"
                        options={still}
                        component={TabsNavigator}
                    />
                    <RootStack.Screen
                        name="Settings"
                        component={SettingsScreen}
                    />
                    <RootStack.Screen
                        name="WeightLog"
                        component={WeightLogScreen}
                    />
                    <RootStack.Screen
                        name="TrainingCalendar"
                        component={TrainingCalendarScreen}
                    />
                    <RootStack.Screen
                        name="Exercises"
                        component={ExercisesScreen}
                    />
                    <RootStack.Screen
                        name="WeeklySets"
                        component={WeeklySetsScreen}
                    />
                    <RootStack.Screen
                        name="Shopping"
                        component={CartScreen}
                    />
                    <RootStack.Screen
                        name="Workout"
                        component={WorkoutScreen}
                    />
                    <RootStack.Screen
                        name="Points"
                        component={PointsScreen}
                    />
                    <RootStack.Screen
                        name="Conversation"
                        component={ConversationScreen}
                    />
                    <RootStack.Screen
                        name="Tree"
                        component={TreePage}
                    />
                </RootStack.Navigator>
            </NavigationContainer>
            {/* Above all pages, so it stands still while they slide (ADR 0043). */}
            <BottomBar key={`bar-${dataVersion}`} place={barPlace} navigation={rootNavigation} />
            {/* Outside the key, as its bubble may be open. */}
            {Platform.OS === 'web' && barPlace !== 'hidden' ? (
                <AssistantOnBar
                    place={barPlace}
                    onSetUp={() => navigation.navigate('Settings', { page: 'ai' })}
                    onOpen={() => navigation.navigate('Conversation', undefined, { pop: true })}
                />
            ) : null}
            <FirstSyncPrompt />
        </AssistantProvider>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background,
    },
});

export default AppNavigator;
