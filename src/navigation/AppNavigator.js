import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import WelcomeScreen from '../screens/WelcomeScreen';
import ProfileSetupScreen from '../screens/ProfileSetupScreen';
import DashboardScreen from '../screens/DashboardScreen';
import DietScreen from '../screens/DietScreen';
import SettingsScreen from '../screens/SettingsScreen';
import CartScreen from '../screens/CartScreen';
import DishesScreen from '../screens/DishesScreen';
import IngredientsScreen from '../screens/IngredientsScreen';
import { useTheme } from '../theme/ThemeContext';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
    const { colors } = useTheme();

    return (
        <NavigationContainer>
            <Stack.Navigator
                initialRouteName="Welcome"
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: colors.background },
                    animation: 'slide_from_right',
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

export default AppNavigator;
