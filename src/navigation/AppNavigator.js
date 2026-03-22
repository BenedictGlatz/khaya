import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';

import WelcomeScreen from '../screens/WelcomeScreen';
import ProfileSetupScreen from '../screens/ProfileSetupScreen';
import DashboardScreen from '../screens/DashboardScreen';
import DietScreen from '../screens/DietScreen';
import SettingsScreen from '../screens/SettingsScreen';
import CartScreen from '../screens/CartScreen';
import DishesScreen from '../screens/DishesScreen';
import IngredientsScreen from '../screens/IngredientsScreen';
import { useTheme } from '../theme/ThemeContext';
import { loadUserProfile } from '../utils/storage';
import { createLogger } from '../utils/logger';

const logger = createLogger('Navigation');

const Stack = createNativeStackNavigator();

/**
 * Root navigation stack with conditional initial route based on profile existence.
 * @returns {React.ReactElement} Rendered navigation container with screen stack
 */
const AppNavigator = () => {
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

const createStyles = (colors) => StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background,
    },
});

export default AppNavigator;
