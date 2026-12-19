/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState, useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import type { NavigationState } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

import WelcomeScreen from '@features/profile/WelcomeScreen';
import ProfileSetupScreen from '@features/profile/ProfileSetupScreen';
import SettingsScreen from '@features/settings/SettingsScreen';
import TabsNavigator from './TabsNavigator';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { loadUserProfile } from '@core/storage';
import { onSyncedDataChange, startCloudSync } from '@core/sync';
import FirstSyncPrompt from '@features/sync/FirstSyncPrompt';
import { createLogger } from '@core/logger';
import type { RootStackParamList } from './types';

const logger = createLogger('Navigation');

const Stack = createNativeStackNavigator<RootStackParamList>();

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
    const styles = createStyles(colors);
    const [isLoading, setIsLoading] = useState(true);
    const [hasProfile, setHasProfile] = useState(false);
    // Bumped after a sync changed the data: a new key mounts every screen afresh.
    const [dataVersion, setDataVersion] = useState(0);
    // Where the user is, so the fresh screens open in the same place.
    const navigationState = useRef<NavigationState | undefined>(undefined);

    useEffect(() => startCloudSync(), []);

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
        <>
            <NavigationContainer
                key={dataVersion}
                initialState={navigationState.current}
                onStateChange={state => { navigationState.current = state; }}
            >
                <Stack.Navigator
                    initialRouteName={hasProfile ? 'Tabs' : 'Welcome'}
                    screenOptions={{
                        headerShown: false,
                        contentStyle: { backgroundColor: colors.background },
                        animation: 'none',
                    }}
                >
                    <Stack.Screen
                        name="Welcome"
                        component={WelcomeScreen}
                    />
                    <Stack.Screen
                        name="ProfileSetup"
                        component={ProfileSetupScreen}
                        options={{
                            headerShown: true,
                            headerTitle: '',
                            headerStyle: {
                                backgroundColor: colors.background,
                            },
                            headerTintColor: colors.text,
                            headerShadowVisible: false,
                        }}
                    />
                    <Stack.Screen
                        name="Tabs"
                        component={TabsNavigator}
                    />
                    <Stack.Screen
                        name="Settings"
                        component={SettingsScreen}
                    />
                </Stack.Navigator>
            </NavigationContainer>
            <FirstSyncPrompt />
        </>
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
