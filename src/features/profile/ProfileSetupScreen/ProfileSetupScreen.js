/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    StatusBar,
    TouchableOpacity,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import InputField from '@shared/InputField';
import Button from '@shared/Button';
import { saveUserProfile, loadUserProfile, saveWeightEntry } from '@core/storage';
import { useTheme } from '@theme/ThemeContext';
import BottomNav from '@shared/BottomNav';

/**
 * Multi-step profile setup screen for personal data and activity levels.
 * @param {object} props - Component props
 * @param {object} props.navigation - React Navigation navigation object
 * @returns {React.ReactElement} Rendered profile setup screen
 */
const ProfileSetupScreen = ({ navigation }) => {
    const { t } = useTranslation();
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    // Personal data state
    const [name, setName] = useState('');
    const [birthday, setBirthday] = useState('');
    const [gender, setGender] = useState('M');
    const [height, setHeight] = useState('');
    const [initialWeight, setInitialWeight] = useState(''); // Only for first-time setup
    const [isFirstTimeSetup, setIsFirstTimeSetup] = useState(true);
    const [kcalAdjustment, setKcalAdjustment] = useState('0');
    const [gymCost, setGymCost] = useState('');
    const [shoppingDay, setShoppingDay] = useState('Saturday'); // Day of week for shopping
    const [activeTab, setActiveTab] = useState('home');

    // Activity data state (hours per day)
    const [sleep, setSleep] = useState('8');
    const [sitLie, setSitLie] = useState('0');
    const [sit, setSit] = useState('9');
    const [sitWalk, setSitWalk] = useState('3');
    const [walkStand, setWalkStand] = useState('2');
    const [stressful, setStressful] = useState('2');

    const [loading, setLoading] = useState(false);

    // Load existing profile data when component mounts
    useEffect(() => {
        const loadExistingProfile = async () => {
            const existingProfile = await loadUserProfile();
            if (existingProfile) {
                // Existing user - not first-time setup
                setIsFirstTimeSetup(false);

                // Load personal data
                setName(existingProfile.name || '');
                setBirthday(existingProfile.birthday || '');
                setGender(existingProfile.gender === 'D' ? 'M' : (existingProfile.gender || 'M'));
                setHeight(existingProfile.height?.toString() || '');
                setKcalAdjustment(existingProfile.kcalAdjustment?.toString() || '0');
                setGymCost(existingProfile.gymCost?.toString() || '');
                setShoppingDay(existingProfile.shoppingDay || 'Saturday');
                if (existingProfile.activities) {
                    setSleep(existingProfile.activities.sleep?.toString() || '8');
                    setSitLie(existingProfile.activities.sitLie?.toString() || '0');
                    setSit(existingProfile.activities.sit?.toString() || '9');
                    setSitWalk(existingProfile.activities.sitWalk?.toString() || '3');
                    setWalkStand(existingProfile.activities.walkStand?.toString() || '2');
                    setStressful(existingProfile.activities.stressful?.toString() || '2');
                }
            }
        };

        loadExistingProfile();
    }, []);

    // Calculate total hours
    const totalHours =
        parseFloat(sleep || 0) +
        parseFloat(sitLie || 0) +
        parseFloat(sit || 0) +
        parseFloat(sitWalk || 0) +
        parseFloat(walkStand || 0) +
        parseFloat(stressful || 0);

    const handleTabPress = (tabId) => {
        setActiveTab(tabId);
        switch (tabId) {
            case 'planner':
                navigation.navigate('Diet');
                break;
            case 'cart':
                navigation.navigate('Cart');
                break;
            case 'dishes':
                navigation.navigate('Dishes');
                break;
            case 'ingredients':
                navigation.navigate('Ingredients');
                break;
            case 'home':
                navigation.navigate('Dashboard');
                break;
            default:
                break;
        }
    };

    const handleSave = async () => {
        // Basic validation
        if (!name.trim()) {
            Alert.alert(t('common:error'), t('profile.errorName'));
            return;
        }
        if (!height) {
            Alert.alert(t('common:error'), t('profile.errorHeight'));
            return;
        }
        // Only require weight on first-time setup
        if (isFirstTimeSetup && !initialWeight) {
            Alert.alert(t('common:error'), t('profile.errorWeight'));
            return;
        }
        if (Math.abs(totalHours - 24) > 0.001) {
            Alert.alert(t('common:error'), t('profile.errorHours'));
            return;
        }

        setLoading(true);

        const profileData = {
            // Personal data
            name: name.trim(),
            birthday,
            gender: gender === 'D' ? 'M' : gender,
            height: parseFloat(height),
            kcalAdjustment: parseFloat(kcalAdjustment) || 0,
            gymCost: parseFloat(gymCost) || 0,
            shoppingDay, // Day of week for shopping

            // Activities
            activities: {
                sleep: parseFloat(sleep) || 0,
                sitLie: parseFloat(sitLie) || 0,
                sit: parseFloat(sit) || 0,
                sitWalk: parseFloat(sitWalk) || 0,
                walkStand: parseFloat(walkStand) || 0,
                stressful: parseFloat(stressful) || 0,
            },

            // Metadata
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        const success = await saveUserProfile(profileData);

        // If first-time setup, save initial weight to weight history
        if (isFirstTimeSetup && initialWeight) {
            const today = new Date().toISOString().split('T')[0];
            await saveWeightEntry(today, parseFloat(initialWeight));
        }

        setLoading(false);

        if (success) {
            navigation.replace('Dashboard');
        } else {
            Alert.alert(t('common:error'), t('profile.errorSave'));
        }
    };

    const GenderButton = ({ value, label }) => (
        <TouchableOpacity
            style={[
                styles.genderButton,
                gender === value && styles.genderButtonActive,
            ]}
            onPress={() => setGender(value)}
        >
            <Text
                style={[
                    styles.genderButtonText,
                    gender === value && styles.genderButtonTextActive,
                ]}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>{t('profile.header')}</Text>
                    <Text style={styles.subtitle}>
                        {t('profile.subtitle')}
                    </Text>
                </View>

                {/* Personal Data Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('profile.personalData')}</Text>

                    <InputField
                        label={t('profile.name')}
                        value={name}
                        onChangeText={setName}
                        placeholder={t('profile.namePlaceholder')}
                    />

                    <InputField
                        label={t('profile.birthday')}
                        value={birthday}
                        onChangeText={setBirthday}
                        placeholder="DD.MM.YYYY"
                    />

                    <View style={styles.fieldContainer}>
                        <Text style={styles.label}>{t('profile.gender')}</Text>
                        <View style={styles.genderContainer}>
                            <GenderButton value="M" label={t('profile.male')} />
                            <GenderButton value="F" label={t('profile.female')} />
                        </View>
                    </View>

                    <InputField
                        label={t('profile.height')}
                        value={height}
                        onChangeText={setHeight}
                        placeholder="180"
                        keyboardType="numeric"
                        suffix="cm"
                    />

                    {/* Only show weight input on first-time setup */}
                    {isFirstTimeSetup && (
                        <InputField
                            label={t('profile.startingWeight')}
                            value={initialWeight}
                            onChangeText={setInitialWeight}
                            placeholder="80.0"
                            keyboardType="numeric"
                            suffix="kg"
                        />
                    )}

                    <InputField
                        label={t('profile.kcalAdjustment')}
                        value={kcalAdjustment}
                        onChangeText={setKcalAdjustment}
                        placeholder="0"
                        keyboardType="numeric"
                        suffix="kcal"
                    />

                    <InputField
                        label={t('profile.gymCost')}
                        value={gymCost}
                        onChangeText={setGymCost}
                        placeholder="50"
                        keyboardType="numeric"
                        suffix="€"
                    />

                    {/* Shopping Day Selector */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={styles.label}>{t('profile.shoppingDay')}</Text>
                        <View style={styles.shoppingDayContainer}>
                            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                                <TouchableOpacity
                                    key={day}
                                    style={[
                                        styles.dayButton,
                                        shoppingDay === day && styles.dayButtonActive,
                                    ]}
                                    onPress={() => setShoppingDay(day)}
                                >
                                    <Text style={[
                                        styles.dayButtonText,
                                        shoppingDay === day && styles.dayButtonTextActive,
                                    ]}>
                                        {t(`profile.daysShort.${day.substring(0, 3).toLowerCase()}`)}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>

                {/* Activities Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('profile.dailyActivities')}</Text>
                    <Text style={styles.sectionSubtitle}>{t('profile.hoursPerDay')}</Text>

                    <View style={styles.activitiesGrid}>
                        <View style={styles.activityRow}>
                            <InputField
                                label={t('profile.sleep')}
                                value={sleep}
                                onChangeText={setSleep}
                                placeholder="8"
                                keyboardType="numeric"
                                suffix="h"
                                style={styles.activityInput}
                            />
                            <InputField
                                label={t('profile.sitLie')}
                                value={sitLie}
                                onChangeText={setSitLie}
                                placeholder="0"
                                keyboardType="numeric"
                                suffix="h"
                                style={styles.activityInput}
                            />
                        </View>

                        <View style={styles.activityRow}>
                            <InputField
                                label={t('profile.sit')}
                                value={sit}
                                onChangeText={setSit}
                                placeholder="9"
                                keyboardType="numeric"
                                suffix="h"
                                style={styles.activityInput}
                            />
                            <InputField
                                label={t('profile.sitWalk')}
                                value={sitWalk}
                                onChangeText={setSitWalk}
                                placeholder="3"
                                keyboardType="numeric"
                                suffix="h"
                                style={styles.activityInput}
                            />
                        </View>

                        <View style={styles.activityRow}>
                            <InputField
                                label={t('profile.walkStand')}
                                value={walkStand}
                                onChangeText={setWalkStand}
                                placeholder="2"
                                keyboardType="numeric"
                                suffix="h"
                                style={styles.activityInput}
                            />
                            <InputField
                                label={t('profile.stressful')}
                                value={stressful}
                                onChangeText={setStressful}
                                placeholder="2"
                                keyboardType="numeric"
                                suffix="h"
                                style={styles.activityInput}
                            />
                        </View>
                    </View>

                    {/* Total hours indicator */}
                    <View style={styles.totalContainer}>
                        <Text style={styles.totalLabel}>{t('profile.totalHours')}</Text>
                        <Text style={[
                            styles.totalValue,
                            totalHours === 24 ? styles.totalValid : styles.totalInvalid,
                        ]}>
                            {totalHours}/24
                        </Text>
                    </View>
                </View>

                {/* Save Button */}
                <View style={styles.buttonContainer}>
                    <Button
                        title={t('profile.saveAndContinue')}
                        onPress={handleSave}
                        loading={loading}
                    />
                </View>
            </ScrollView>

            {!isFirstTimeSetup && (
                <BottomNav activeTab={activeTab} onTabPress={handleTabPress} />
            )}
        </SafeAreaView>
    );
};

const createStyles = (colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingBottom: 40,
    },
    header: {
        marginTop: 20,
        marginBottom: 32,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: colors.textSecondary,
    },
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: colors.primary,
        marginBottom: 8,
    },
    sectionSubtitle: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 16,
    },
    fieldContainer: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.textSecondary,
        marginBottom: 8,
    },
    genderContainer: {
        flexDirection: 'row',
        gap: 12,
    },
    genderButton: {
        flex: 1,
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 12,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.surfaceLight,
        alignItems: 'center',
    },
    genderButtonActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    genderButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.textSecondary,
    },
    genderButtonTextActive: {
        color: colors.background,
    },
    activitiesGrid: {
        gap: 0,
    },
    activityRow: {
        flexDirection: 'row',
        gap: 12,
    },
    activityInput: {
        flex: 1,
    },
    totalContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 16,
        backgroundColor: colors.surface,
        borderRadius: 12,
        marginTop: 8,
    },
    totalLabel: {
        fontSize: 16,
        color: colors.textSecondary,
        marginRight: 8,
    },
    totalValue: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    totalValid: {
        color: colors.success,
    },
    totalInvalid: {
        color: colors.warning,
    },
    shoppingDayContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 8,
    },
    dayButton: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: colors.surface,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.surfaceLight,
    },
    dayButtonActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    dayButtonText: {
        fontSize: 14,
        color: colors.textSecondary,
        fontWeight: '500',
    },
    dayButtonTextActive: {
        color: colors.background,
        fontWeight: '600',
    },
    buttonContainer: {
        marginTop: 16,
    },
});

export default ProfileSetupScreen;
