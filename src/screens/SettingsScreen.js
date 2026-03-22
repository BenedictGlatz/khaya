import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Switch,
    TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import Slider from '@react-native-community/slider';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_STORAGE_KEY } from '../i18n/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme/ThemeContext';
import { loadUserProfile, saveUserProfile } from '../utils/storage';
import { seedDatabase } from '../utils/seedDatabase';
import BottomNav from '../components/BottomNav';
import {
    DEFAULT_PHASE_PERCENTS,
    PHASE_PERCENT_MIN_BULK,
    PHASE_PERCENT_MAX_BULK,
    PHASE_PERCENT_MIN_CUT,
    PHASE_PERCENT_MAX_CUT,
    DEFAULT_RANGE_LIMITERS,
    normalizePhasePercents,
    normalizeRangeLimiters,
    normalizeProfileSettings,
    calculateBMR,
    calculateTDEE,
    calculateAge,
} from '../utils/calculations';
import { createLogger } from '../utils/logger';

const logger = createLogger('SettingsScreen');

// Back arrow icon
const BackIcon = ({ color }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path
            d="M19 12H5M5 12L12 19M5 12L12 5"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

const DAY_KEYS = [
    { value: 1, key: 'mon' },
    { value: 2, key: 'tue' },
    { value: 3, key: 'wed' },
    { value: 4, key: 'thu' },
    { value: 5, key: 'fri' },
    { value: 6, key: 'sat' },
    { value: 0, key: 'sun' },
];

/**
 * Settings screen for theme, language, phase configuration, and week start day.
 * @param {object} props - Component props
 * @param {object} props.navigation - React Navigation navigation object
 * @returns {React.ReactElement} Rendered settings screen
 */
const SettingsScreen = ({ navigation }) => {
    const { colors, isDarkMode, setDarkMode } = useTheme();
    const { t, i18n } = useTranslation();
    const [notifications, setNotifications] = useState(true);
    const [weekStartDay, setWeekStartDay] = useState(1); // 0=Sun, 1=Mon, ..., 6=Sat (default: Monday)
    const [phasePercentsTexts, setPhasePercentsTexts] = useState({
        bulk: DEFAULT_PHASE_PERCENTS.bulk.toString(),
        cut: DEFAULT_PHASE_PERCENTS.cut.toString(),
    });
    const [phasePercentsPersisted, setPhasePercentsPersisted] = useState(DEFAULT_PHASE_PERCENTS);
    const [rangeLimitersTexts, setRangeLimitersTexts] = useState({
        bulk: DEFAULT_RANGE_LIMITERS.bulk.toString(),
        cut: DEFAULT_RANGE_LIMITERS.cut.toString(),
    });
    const [rangeLimitersPersisted, setRangeLimitersPersisted] = useState(DEFAULT_RANGE_LIMITERS);
    const [userProfile, setUserProfile] = useState(null);
    const [latestWeight, setLatestWeight] = useState(null);
    const [activeTab, setActiveTab] = useState('home'); // Track active tab for navigation

    useEffect(() => {
        // Load settings from storage
        loadUserProfile().then(async profile => {
            setUserProfile(profile);
            const settings = normalizeProfileSettings(profile?.settings);
            setNotifications(settings.notifications ?? true);
            setWeekStartDay(settings.weekStartDay ?? 1);
            setPhasePercentsPersisted(settings.phasePercents);
            setPhasePercentsTexts({
                bulk: settings.phasePercents.bulk.toString(),
                cut: settings.phasePercents.cut.toString(),
            });
            setRangeLimitersPersisted(settings.rangeLimiters);
            setRangeLimitersTexts({
                bulk: settings.rangeLimiters.bulk.toString(),
                cut: settings.rangeLimiters.cut.toString(),
            });

            // Load latest weight
            const { getLatestWeight } = require('../utils/storage');
            const weight = await getLatestWeight();
            setLatestWeight(weight);
        });
    }, []);

    const clampPercent = (value, phaseKey) => {
        if (phaseKey === 'bulk') {
            return Math.max(PHASE_PERCENT_MIN_BULK, Math.min(PHASE_PERCENT_MAX_BULK, value));
        } else if (phaseKey === 'cut') {
            return Math.max(PHASE_PERCENT_MIN_CUT, Math.min(PHASE_PERCENT_MAX_CUT, value));
        }
        return value;
    };

    const calculateUserTDEE = () => {
        if (!userProfile || !latestWeight) return null;
        // latestWeight is an object like { date, weight }, extract the weight value
        const weightValue = latestWeight.weight || latestWeight;
        const age = calculateAge(userProfile.birthday);
        const bmr = calculateBMR(weightValue, userProfile.height, age, userProfile.gender);
        const tdee = calculateTDEE(bmr, userProfile.activities);
        return tdee;
    };

    const sanitizePercentInput = (value) => value.replace(/[^0-9-]/g, '').replace(/(?!^)-/g, '');

    const parsePercentOrNull = (value) => {
        const parsed = parseInt(value, 10);
        return Number.isFinite(parsed) ? parsed : null;
    };

    const parseRangeLimiterOrNull = (value) => {
        const parsed = parseInt(value, 10);
        // Ensure range is at least 0
        return (Number.isFinite(parsed) && parsed >= 0) ? parsed : null;
    };

    const setPhasePercentsText = (phaseKey, value) => {
        const sanitized = sanitizePercentInput(value);
        setPhasePercentsTexts((prev) => ({
            ...prev,
            [phaseKey]: sanitized,
        }));
    };

    const setRangeLimitersText = (phaseKey, value) => {
        // Only allow positive integers
        const sanitized = value.replace(/[^0-9]/g, '');
        setRangeLimitersTexts((prev) => ({
            ...prev,
            [phaseKey]: sanitized,
        }));
    };

    const updateSettings = async (updates) => {
        try {
            const profile = await loadUserProfile() || {};
            const currentSettings = normalizeProfileSettings(profile.settings);
            const mergedPhasePercents = normalizePhasePercents({
                ...currentSettings.phasePercents,
                ...(updates.phasePercents || {}),
            });
            const nextSettings = {
                ...currentSettings,
                ...updates,
                phasePercents: mergedPhasePercents,
                rangeLimiters: normalizeRangeLimiters({
                    ...currentSettings.rangeLimiters,
                    ...(updates.rangeLimiters || {}),
                }),
            };
            await saveUserProfile({ ...profile, settings: nextSettings, updatedAt: new Date().toISOString() });
            return nextSettings;
        } catch (error) {
            logger.error('Error saving settings:', error);
            return null;
        }
    };

    const handleDarkModeToggle = (value) => {
        setDarkMode(value);
    };


    const handleNotificationsToggle = (value) => {
        setNotifications(value);
        updateSettings({ notifications: value });
    };

    const handleSeedDatabase = async () => {
        const result = await seedDatabase();
        if (result.success) {
            alert(t('settings.seedSuccess', { ingredientsAdded: result.ingredientsAdded, dishesAdded: result.dishesAdded }));
        } else {
            alert(t('settings.seedError', { error: result.error }));
        }
    };

    const handleWeekStartDayChange = (dayValue) => {
        setWeekStartDay(dayValue);
        updateSettings({ weekStartDay: dayValue });
    };

    const getSliderValue = (phaseKey) => {
        const parsed = parsePercentOrNull(phasePercentsTexts[phaseKey]);
        if (parsed === null) {
            return phasePercentsPersisted[phaseKey];
        }
        return clampPercent(parsed);
    };

    const commitPhasePercent = async (phaseKey, valueOrText) => {
        const nextRaw = typeof valueOrText === 'number'
            ? Math.round(valueOrText)
            : parsePercentOrNull(valueOrText);
        const fallbackValue = DEFAULT_PHASE_PERCENTS[phaseKey];
        const clampedValue = clampPercent(nextRaw ?? fallbackValue, phaseKey);
        const nextSettings = await updateSettings({ phasePercents: { [phaseKey]: clampedValue } });
        if (!nextSettings?.phasePercents) {
            return;
        }

        setPhasePercentsPersisted(nextSettings.phasePercents);
        setPhasePercentsTexts({
            bulk: nextSettings.phasePercents.bulk.toString(),
            cut: nextSettings.phasePercents.cut.toString(),
        });
    };

    const commitRangeLimiter = async (phaseKey, value) => {
        const nextRaw = parseRangeLimiterOrNull(value);
        const fallbackValue = DEFAULT_RANGE_LIMITERS[phaseKey];
        const finalValue = nextRaw ?? fallbackValue;

        const nextSettings = await updateSettings({ rangeLimiters: { [phaseKey]: finalValue } });
        if (!nextSettings?.rangeLimiters) return;

        setRangeLimitersPersisted(nextSettings.rangeLimiters);
        setRangeLimitersTexts({
            bulk: nextSettings.rangeLimiters.bulk.toString(),
            cut: nextSettings.rangeLimiters.cut.toString(),
        });
    };

    const handleTabPress = (tabId) => {
        setActiveTab(tabId);

        // Navigate based on tab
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

    // Dynamic styles
    const dynamicStyles = {
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            paddingVertical: 16,
        },
        headerTitle: {
            fontSize: 20,
            fontWeight: '600',
            color: colors.text,
        },
        sectionTitle: {
            fontSize: 12,
            fontWeight: '600',
            color: colors.textSecondary,
            letterSpacing: 1,
            marginBottom: 12,
        },
        settingItem: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 16,
            marginBottom: 8,
        },
        phaseSettingCard: {
            flexDirection: 'column',
            alignItems: 'stretch',
        },
        phaseHeaderRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
        },
        phaseLabelWrap: {
            flex: 1,
            marginRight: 12,
        },
        phaseSlider: {
            width: '100%',
            height: 36,
        },
        settingLabel: {
            fontSize: 16,
            fontWeight: '500',
            color: colors.text,
            marginBottom: 4,
        },
        settingDescription: {
            fontSize: 13,
            color: colors.textSecondary,
        },
        percentInput: {
            minWidth: 72,
            textAlign: 'right',
            fontSize: 16,
            color: colors.text,
            fontWeight: '600',
            paddingVertical: 6,
            paddingHorizontal: 10,
            borderRadius: 8,
            backgroundColor: colors.surfaceLight,
        },
        settingButton: {
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            marginBottom: 8,
        },
        settingButtonText: {
            fontSize: 16,
            color: colors.primary,
            fontWeight: '500',
        },
        dangerButton: {
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.error,
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            marginBottom: 8,
        },
        dangerButtonText: {
            fontSize: 16,
            color: colors.error,
            fontWeight: '500',
        },
        aboutItem: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 16,
            marginBottom: 8,
        },
        aboutLabel: {
            fontSize: 16,
            color: colors.text,
        },
        aboutValue: {
            fontSize: 16,
            color: colors.textSecondary,
        },
    };

    return (
        <SafeAreaView style={dynamicStyles.container}>
            <StatusBar
                barStyle={isDarkMode ? 'light-content' : 'dark-content'}
                backgroundColor={colors.background}
            />

            {/* Header */}
            <View style={dynamicStyles.header}>
                <TouchableOpacity
                    style={{ padding: 8 }}
                    onPress={() => navigation.goBack()}
                >
                    <BackIcon color={colors.text} />
                </TouchableOpacity>
                <Text style={dynamicStyles.headerTitle}>{t('settings.header')}</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
                showsVerticalScrollIndicator={false}
            >
                {/* Profile Section */}
                <View style={{ marginBottom: 32 }}>
                    <Text style={dynamicStyles.sectionTitle}>{t('settings.profile')}</Text>

                    <TouchableOpacity
                        style={dynamicStyles.settingButton}
                        onPress={() => navigation.navigate('ProfileSetup')}
                    >
                        <Text style={dynamicStyles.settingButtonText}>{t('settings.editProfile')}</Text>
                    </TouchableOpacity>
                </View>

                {/* Planner Section */}
                <View style={{ marginBottom: 32 }}>
                    <Text style={dynamicStyles.sectionTitle}>{t('settings.planner')}</Text>

                    <View style={dynamicStyles.settingItem}>
                        <View style={{ flex: 1 }}>
                            <Text style={dynamicStyles.settingLabel}>{t('settings.weekStartsOn')}</Text>
                            <Text style={dynamicStyles.settingDescription}>
                                {t('settings.weekStartsOnDescription')}
                            </Text>
                            <View style={{ flexDirection: 'row', marginTop: 12, justifyContent: 'space-between' }}>
                                {DAY_KEYS.map((day) => (
                                    <TouchableOpacity
                                        key={day.value}
                                        onPress={() => handleWeekStartDayChange(day.value)}
                                        style={{
                                            paddingVertical: 8,
                                            paddingHorizontal: 10,
                                            borderRadius: 8,
                                            backgroundColor: weekStartDay === day.value ? colors.primary : colors.surfaceLight,
                                        }}
                                    >
                                        <Text style={{
                                            fontSize: 13,
                                            fontWeight: weekStartDay === day.value ? '600' : '400',
                                            color: weekStartDay === day.value ? '#000' : colors.textSecondary,
                                        }}>
                                            {t(`settings.daysOfWeek.${day.key}`)}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </View>
                </View>

                {/* Calories Section */}
                <View style={{ marginBottom: 32 }}>
                    <Text style={dynamicStyles.sectionTitle}>{t('settings.calorieGoalAdjustments')}</Text>

                    <View style={[dynamicStyles.settingItem, dynamicStyles.phaseSettingCard]}>
                        <View style={dynamicStyles.phaseHeaderRow}>
                            <View style={dynamicStyles.phaseLabelWrap}>
                                <Text style={dynamicStyles.settingLabel}>{t('settings.bulkPercent')}</Text>
                                <Text style={dynamicStyles.settingDescription}>{t('settings.appliedToTotalEnergy')}</Text>
                            </View>
                            <TextInput
                                value={phasePercentsTexts.bulk}
                                onChangeText={(text) => setPhasePercentsText('bulk', text)}
                                onBlur={() => commitPhasePercent('bulk', phasePercentsTexts.bulk)}
                                onSubmitEditing={() => commitPhasePercent('bulk', phasePercentsTexts.bulk)}
                                keyboardType="numeric"
                                style={dynamicStyles.percentInput}
                                maxLength={4}
                            />
                        </View>
                        <Slider
                            style={dynamicStyles.phaseSlider}
                            minimumValue={PHASE_PERCENT_MIN_BULK}
                            maximumValue={PHASE_PERCENT_MAX_BULK}
                            step={1}
                            value={getSliderValue('bulk')}
                            onValueChange={(value) => setPhasePercentsText('bulk', String(Math.round(value)))}
                            onSlidingComplete={(value) => commitPhasePercent('bulk', value)}
                            minimumTrackTintColor={colors.primary}
                            maximumTrackTintColor={colors.surfaceLight}
                            thumbTintColor={colors.text}
                        />
                        {(() => {
                            const tdee = calculateUserTDEE();
                            if (!tdee) {
                                return (
                                    <Text style={[dynamicStyles.settingDescription, { marginTop: 8, textAlign: 'center', fontStyle: 'italic' }]}>
                                        {t('settings.completeProfile')}
                                    </Text>
                                );
                            }
                            const currentPercent = getSliderValue('bulk');
                            const calories = Math.round(tdee * (1 + currentPercent / 100));
                            return (
                                <Text style={[dynamicStyles.settingDescription, { marginTop: 8, textAlign: 'center' }]}>
                                    {t('settings.calorieCalc', { calories, tdee, surplus: Math.round(tdee * currentPercent / 100) })}
                                </Text>
                            );
                        })()}


                        {/* Range Limiter for Bulk */}
                        <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: colors.surfaceLight, paddingTop: 12 }}>
                            <View style={dynamicStyles.phaseHeaderRow}>
                                <View style={dynamicStyles.phaseLabelWrap}>
                                    <Text style={[dynamicStyles.settingLabel, { fontSize: 14 }]}>{t('settings.rangeLimiter')}</Text>
                                    <Text style={dynamicStyles.settingDescription}>{t('settings.rangeLimiterDescription')}</Text>
                                </View>
                                <TextInput
                                    value={rangeLimitersTexts.bulk}
                                    onChangeText={(text) => setRangeLimitersText('bulk', text)}
                                    onBlur={() => commitRangeLimiter('bulk', rangeLimitersTexts.bulk)}
                                    onSubmitEditing={() => commitRangeLimiter('bulk', rangeLimitersTexts.bulk)}
                                    keyboardType="numeric"
                                    style={dynamicStyles.percentInput}
                                    maxLength={4}
                                />
                            </View>
                        </View>
                    </View>

                    <View style={[dynamicStyles.settingItem, dynamicStyles.phaseSettingCard]}>
                        <View style={dynamicStyles.phaseHeaderRow}>
                            <View style={dynamicStyles.phaseLabelWrap}>
                                <Text style={dynamicStyles.settingLabel}>{t('settings.cutPercent')}</Text>
                                <Text style={dynamicStyles.settingDescription}>{t('settings.appliedToTotalEnergy')}</Text>
                            </View>
                            <TextInput
                                value={phasePercentsTexts.cut}
                                onChangeText={(text) => setPhasePercentsText('cut', text)}
                                onBlur={() => commitPhasePercent('cut', phasePercentsTexts.cut)}
                                onSubmitEditing={() => commitPhasePercent('cut', phasePercentsTexts.cut)}
                                keyboardType="numeric"
                                style={dynamicStyles.percentInput}
                                maxLength={4}
                            />
                        </View>
                        <Slider
                            style={dynamicStyles.phaseSlider}
                            minimumValue={0}
                            maximumValue={-PHASE_PERCENT_MIN_CUT}
                            step={1}
                            value={-getSliderValue('cut')}
                            onValueChange={(value) => setPhasePercentsText('cut', String(Math.round(-value)))}
                            onSlidingComplete={(value) => commitPhasePercent('cut', -value)}
                            minimumTrackTintColor={colors.primary}
                            maximumTrackTintColor={colors.surfaceLight}
                            thumbTintColor={colors.text}
                        />
                        {(() => {
                            const tdee = calculateUserTDEE();
                            if (!tdee) {
                                return (
                                    <Text style={[dynamicStyles.settingDescription, { marginTop: 8, textAlign: 'center', fontStyle: 'italic' }]}>
                                        {t('settings.completeProfile')}
                                    </Text>
                                );
                            }
                            const currentPercent = getSliderValue('cut');
                            const calories = Math.round(tdee * (1 + currentPercent / 100));
                            return (
                                <Text style={[dynamicStyles.settingDescription, { marginTop: 8, textAlign: 'center' }]}>
                                    {t('settings.calorieCalcDeficit', { calories, tdee, deficit: Math.round(tdee * currentPercent / 100) })}
                                </Text>
                            );
                        })()}


                        {/* Range Limiter for Cut */}
                        <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: colors.surfaceLight, paddingTop: 12 }}>
                            <View style={dynamicStyles.phaseHeaderRow}>
                                <View style={dynamicStyles.phaseLabelWrap}>
                                    <Text style={[dynamicStyles.settingLabel, { fontSize: 14 }]}>{t('settings.rangeLimiter')}</Text>
                                    <Text style={dynamicStyles.settingDescription}>{t('settings.rangeLimiterDescription')}</Text>
                                </View>
                                <TextInput
                                    value={rangeLimitersTexts.cut}
                                    onChangeText={(text) => setRangeLimitersText('cut', text)}
                                    onBlur={() => commitRangeLimiter('cut', rangeLimitersTexts.cut)}
                                    onSubmitEditing={() => commitRangeLimiter('cut', rangeLimitersTexts.cut)}
                                    keyboardType="numeric"
                                    style={dynamicStyles.percentInput}
                                    maxLength={4}
                                />
                            </View>
                        </View>
                    </View>

                    <View style={dynamicStyles.settingItem}>
                        <View style={{ flex: 1 }}>
                            <Text style={dynamicStyles.settingLabel}>{t('settings.maintenance')}</Text>
                            <Text style={dynamicStyles.settingDescription}>
                                {t('settings.maintenanceDescription', { percent: 100 + DEFAULT_PHASE_PERCENTS.maintenance })}
                            </Text>
                        </View>
                    </View>

                    {/* Calorie Preview Section */}
                    {(() => {
                        const tdee = calculateUserTDEE();
                        if (!tdee) return null;

                        const bulkCalories = Math.round(tdee * (1 + phasePercentsPersisted.bulk / 100));
                        const cutCalories = Math.round(tdee * (1 + phasePercentsPersisted.cut / 100));
                        const maintenanceCalories = Math.round(tdee * (1 + DEFAULT_PHASE_PERCENTS.maintenance / 100));

                        return (
                            <View style={{ marginTop: 16 }}>
                                <Text style={[dynamicStyles.sectionTitle, { marginBottom: 12 }]}>{t('settings.caloriePreview')}</Text>
                                <View style={dynamicStyles.settingItem}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={dynamicStyles.settingLabel}>{t('settings.baseTdee')}</Text>
                                        <Text style={dynamicStyles.settingDescription}>{t('settings.baseTdeeDescription')}</Text>
                                    </View>
                                    <Text style={[dynamicStyles.settingLabel, { fontSize: 18 }]}>{tdee} kcal</Text>
                                </View>
                                <View style={dynamicStyles.settingItem}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={dynamicStyles.settingLabel}>{t('settings.bulkTarget')}</Text>
                                        <Text style={dynamicStyles.settingDescription}>{t('settings.bulkTargetDescription', { percent: phasePercentsPersisted.bulk })}</Text>
                                    </View>
                                    <Text style={[dynamicStyles.settingLabel, { fontSize: 18, color: colors.success }]}>{bulkCalories} kcal</Text>
                                </View>
                                <View style={dynamicStyles.settingItem}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={dynamicStyles.settingLabel}>{t('settings.maintenanceTarget')}</Text>
                                        <Text style={dynamicStyles.settingDescription}>{t('settings.maintenanceTargetDescription', { percent: 100 + DEFAULT_PHASE_PERCENTS.maintenance })}</Text>
                                    </View>
                                    <Text style={[dynamicStyles.settingLabel, { fontSize: 18, color: colors.primary }]}>{maintenanceCalories} kcal</Text>
                                </View>
                                <View style={dynamicStyles.settingItem}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={dynamicStyles.settingLabel}>{t('settings.cutTarget')}</Text>
                                        <Text style={dynamicStyles.settingDescription}>{t('settings.cutTargetDescription', { percent: phasePercentsPersisted.cut })}</Text>
                                    </View>
                                    <Text style={[dynamicStyles.settingLabel, { fontSize: 18, color: colors.error }]}>{cutCalories} kcal</Text>
                                </View>
                            </View>
                        );
                    })()}

                </View>

                {/* Appearance Section */}
                <View style={{ marginBottom: 32 }}>
                    <Text style={dynamicStyles.sectionTitle}>{t('settings.appearance')}</Text>

                    <View style={dynamicStyles.settingItem}>
                        <View style={{ flex: 1, marginRight: 16 }}>
                            <Text style={dynamicStyles.settingLabel}>{t('settings.darkMode')}</Text>
                            <Text style={dynamicStyles.settingDescription}>
                                {t('settings.darkModeDescription')}
                            </Text>
                        </View>
                        <Switch
                            value={isDarkMode}
                            onValueChange={handleDarkModeToggle}
                            trackColor={{ false: colors.surfaceLight, true: colors.primary }}
                            thumbColor={colors.text}
                        />
                    </View>
                </View>

                {/* Language Section */}
                <View style={{ marginBottom: 32 }}>
                    <Text style={dynamicStyles.sectionTitle}>{t('settings.language')}</Text>

                    <View style={dynamicStyles.settingItem}>
                        <View style={{ flex: 1, marginRight: 16 }}>
                            <Text style={dynamicStyles.settingLabel}>{t('settings.languageLabel')}</Text>
                            <Text style={dynamicStyles.settingDescription}>
                                {t('settings.languageDescription')}
                            </Text>
                        </View>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                        <TouchableOpacity
                            style={[dynamicStyles.settingItem, { flex: 1, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: i18n.language === 'en' ? colors.primary : 'transparent' }]}
                            onPress={async () => { await i18n.changeLanguage('en'); await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'en'); }}
                        >
                            <Text style={[dynamicStyles.settingLabel, { textAlign: 'center' }]}>{t('settings.english')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[dynamicStyles.settingItem, { flex: 1, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: i18n.language === 'de' ? colors.primary : 'transparent' }]}
                            onPress={async () => { await i18n.changeLanguage('de'); await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'de'); }}
                        >
                            <Text style={[dynamicStyles.settingLabel, { textAlign: 'center' }]}>{t('settings.german')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Notifications Section */}
                <View style={{ marginBottom: 32 }}>
                    <Text style={dynamicStyles.sectionTitle}>{t('settings.notifications')}</Text>

                    <View style={dynamicStyles.settingItem}>
                        <View style={{ flex: 1, marginRight: 16 }}>
                            <Text style={dynamicStyles.settingLabel}>{t('settings.pushNotifications')}</Text>
                            <Text style={dynamicStyles.settingDescription}>
                                {t('settings.pushNotificationsDescription')}
                            </Text>
                        </View>
                        <Switch
                            value={notifications}
                            onValueChange={handleNotificationsToggle}
                            trackColor={{ false: colors.surfaceLight, true: colors.primary }}
                            thumbColor={colors.text}
                        />
                    </View>
                </View>

                {/* Data Section */}
                <View style={{ marginBottom: 32 }}>
                    <Text style={dynamicStyles.sectionTitle}>{t('settings.data')}</Text>

                    <TouchableOpacity
                        style={dynamicStyles.settingButton}
                        onPress={handleSeedDatabase}
                    >
                        <Text style={[dynamicStyles.settingButtonText, { color: colors.primary }]}>
                            {t('settings.seedSampleData')}
                        </Text>
                    </TouchableOpacity>

                    <Text style={[dynamicStyles.settingDescription, { marginTop: 8, paddingHorizontal: 16 }]}>
                        {t('settings.seedDescription')}
                    </Text>

                    <TouchableOpacity style={[dynamicStyles.settingButton, { marginTop: 16 }]}>
                        <Text style={dynamicStyles.settingButtonText}>{t('settings.exportData')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={dynamicStyles.dangerButton}>
                        <Text style={dynamicStyles.dangerButtonText}>{t('settings.clearAllData')}</Text>
                    </TouchableOpacity>
                </View>

                {/* About Section */}
                <View style={{ marginBottom: 32 }}>
                    <Text style={dynamicStyles.sectionTitle}>{t('settings.about')}</Text>

                    <View style={dynamicStyles.aboutItem}>
                        <Text style={dynamicStyles.aboutLabel}>{t('settings.version')}</Text>
                        <Text style={dynamicStyles.aboutValue}>0.13.0</Text>
                    </View>
                </View>
            </ScrollView>

            {/* Bottom Navigation */}
            <BottomNav activeTab={activeTab} onTabPress={handleTabPress} />
        </SafeAreaView>
    );
};

export default SettingsScreen;
