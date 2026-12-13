/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState, useEffect } from 'react';
import type { ReactElement } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

import WelcomeScreen from '@features/profile/WelcomeScreen';
import ProfileSetupScreen from '@features/profile/ProfileSetupScreen';
import DashboardScreen from '@features/dashboard/DashboardScreen';
import DietScreen from '@features/diet/DietScreen';
import SettingsScreen from '@features/settings/SettingsScreen';
import CartScreen from '@features/cart/CartScreen';
import DishesScreen from '@features/dishes/DishesScreen';
import IngredientsScreen from '@features/ingredients/IngredientsScreen';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { loadUserProfile } from '@core/storage';
import { createLogger } from '@core/logger';
import type { RootStackParamList } from './types';

const logger = createLogger('Navigation');

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Root navigation stack with conditional initial route based on profile existence.
 * @returns Rendered navigation container with screen stack
 */
const AppNavigator = (): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const [isLoading, setIsLoading] = useState(true);
    const [hasProfile, setHasProfile] = useState(false);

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
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <NavigationContainer>
            <Stack.Navigator
                initialRouteName={hasProfile ? 'Dashboard' : 'Welcome'}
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
                    name="Dashboard"
                    component={DashboardScreen}
                />
                <Stack.Screen
                    name="Diet"
                    component={DietScreen}
                />
                <Stack.Screen
                    name="Cart"
                    component={CartScreen}
                />
                <Stack.Screen
                    name="Dishes"
                    component={DishesScreen}
                />
                <Stack.Screen
                    name="Ingredients"
                    component={IngredientsScreen}
                />
                <Stack.Screen
                    name="Settings"
                    component={SettingsScreen}
                />
            </Stack.Navigator>
        </NavigationContainer>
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
