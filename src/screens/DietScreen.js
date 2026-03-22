import React, { useState, useCallback, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    StatusBar,
    Modal,
    FlatList,
    Dimensions,
    Alert,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import BottomNav from '../components/BottomNav';
import PresetMenuModal from '../components/PresetMenuModal';
import {
    loadUserProfile,
    getLatestWeight,
    loadAllDishes,
    saveMealPlanItem,
    getMealPlanForDate,
    deleteMealPlanItem,
    saveDynamicSlots,
    loadDynamicSlots,
} from '../utils/storage';
import { useTheme } from '../theme/ThemeContext';
import { useTranslation } from 'react-i18next';
import { createLogger } from '../utils/logger';

const logger = createLogger('DietScreen');
import {
    calculateAge,
    calculateBMR,
    calculateTDEE,
    calculateTargetCalories,
    normalizeProfileSettings,
    calculateMacros,
    DEFAULT_RANGE_LIMITERS,
} from '../utils/calculations';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Short day names (localized via i18n)
const SHORT_DAYS_KEYS = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];

// Meal slots for display
const MEAL_SLOTS = [
    { key: 'breakfast', labelKey: 'diet.mealSlots.breakfast', color: '#9333EA' },
    { key: 'lunch', labelKey: 'diet.mealSlots.lunch', color: '#F59E0B' },
    { key: 'dinner', labelKey: 'diet.mealSlots.dinner', color: '#22C55E' },
];

// Food placeholder icon
const FoodIcon = ({ color }) => (
    <View style={[styles.foodIconContainer, { backgroundColor: color + '30' }]}>
        <Svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <Circle cx="12" cy="12" r="8" fill={color} opacity={0.3} />
            <Path
                d="M12 6C8.69 6 6 8.69 6 12C6 15.31 8.69 18 12 18C15.31 18 18 15.31 18 12C18 8.69 15.31 6 12 6Z"
                fill={color}
            />
        </Svg>
    </View>
);

// Drag handle icon
const DragHandleIcon = ({ color }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Rect x="9" y="6" width="2" height="2" rx="1" fill={color} />
        <Rect x="13" y="6" width="2" height="2" rx="1" fill={color} />
        <Rect x="9" y="11" width="2" height="2" rx="1" fill={color} />
        <Rect x="13" y="11" width="2" height="2" rx="1" fill={color} />
        <Rect x="9" y="16" width="2" height="2" rx="1" fill={color} />
        <Rect x="13" y="16" width="2" height="2" rx="1" fill={color} />
    </Svg>
);

// Plus icon
const PlusIcon = ({ color }) => (
    <Svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <Path d="M12 5V19M5 12H19" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
);

// Close icon
const CloseIcon = ({ color }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path d="M18 6L6 18M6 6L18 18" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

// Trash icon
const TrashIcon = ({ color }) => (
    <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <Path d="M3 6H5H21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M19 6V20C19 21.1 18.1 22 17 22H7C5.9 22 5 21.1 5 20V6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M8 6V4C8 2.9 8.9 2 10 2H14C15.1 2 16 2.9 16 4V6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

// Helper to format date as YYYY-MM-DD
const formatDate = (date) => {
    return date.toISOString().split('T')[0];
};

// Day labels for the week view (localized via i18n at render time)
const DAY_LABEL_KEYS = ['0', '1', '2', '3', '4', '5', '6'];

// Month names (localized via i18n at render time)
const MONTH_NAME_KEYS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];

// Helper to get week dates starting from the last occurrence of weekStartDay
// weekOffset: 0 = current week, -1 = previous week, +1 = next week
const getWeekDates = (weekStartDay = 1, weekOffset = 0, referenceDate = new Date(), t = (k) => k) => {
    // weekStartDay: 0=Sunday, 1=Monday, ..., 6=Saturday
    const today = new Date(referenceDate);
    const currentDayOfWeek = today.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat

    // Calculate days since the last occurrence of weekStartDay
    let daysSince = currentDayOfWeek - weekStartDay;
    if (daysSince < 0) daysSince += 7; // Handle wrap-around

    // Find the start of the week (last occurrence of weekStartDay)
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - daysSince + (weekOffset * 7));

    return Array.from({ length: 7 }, (_, i) => {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + i);
        const dayOfWeek = date.getDay();
        return {
            dayNumber: date.getDate(),
            dayLabel: t(`diet.dayLabels.${dayOfWeek}`),
            fullDate: formatDate(date),
            month: date.getMonth(),
            year: date.getFullYear(),
            monthName: t(`diet.monthNames.${date.getMonth()}`),
            isToday: formatDate(date) === formatDate(new Date()),
        };
    });
};

/**
 * Weekly meal planner screen with calendar navigation and meal slot management.
 * @param {object} props - Component props
 * @param {object} props.navigation - React Navigation navigation object
 * @returns {React.ReactElement} Rendered diet screen
 */
const DietScreen = ({ navigation }) => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslation();
    const [weekStartDay, setWeekStartDay] = useState(1); // 0=Sun, 1=Mon, ..., 6=Sat
    const [weekOffset, setWeekOffset] = useState(0); // 0 = current week, -1 = last week, +1 = next week
    const [currentDayIndex, setCurrentDayIndex] = useState(0); // Index within the week
    const [showDishPicker, setShowDishPicker] = useState(false);
    const [showCalendar, setShowCalendar] = useState(false);
    const [editingSlot, setEditingSlot] = useState(null);
    const [targetCalories, setTargetCalories] = useState(2500);
    const [dishes, setDishes] = useState([]);
    const [mealPlan, setMealPlan] = useState({});
    const [viewMode, setViewMode] = useState('daily'); // 'daily' or 'weekly'
    const [dynamicSlots, setDynamicSlots] = useState([
        { key: 'snack1', snackNum: 1, color: '#3B82F6' },
        { key: 'snack2', snackNum: 2, color: '#EC4899' },
    ]); // For snacks
    const [rangeLimiters, setRangeLimiters] = useState(DEFAULT_RANGE_LIMITERS);
    const [goalPhase, setGoalPhase] = useState('maintenance');
    const [showPresetMenu, setShowPresetMenu] = useState(false);
    const [weeklyTotals, setWeeklyTotals] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
    const [daysWithData, setDaysWithData] = useState(0);
    const targetMacros = calculateMacros(targetCalories);
    // Weekly average targets are just the daily targets
    const weeklyAvgTargetCalories = targetCalories;
    const weeklyAvgTargetMacros = { protein: targetMacros.protein, carbs: targetMacros.carbs, fat: targetMacros.fat };
    // Compute weekly averages (divide totals by days with data)
    const weeklyAvg = daysWithData > 0 ? {
        calories: weeklyTotals.calories / daysWithData,
        protein: weeklyTotals.protein / daysWithData,
        carbs: weeklyTotals.carbs / daysWithData,
        fat: weeklyTotals.fat / daysWithData,
    } : { calories: 0, protein: 0, carbs: 0, fat: 0 };

    const weekDates = getWeekDates(weekStartDay, weekOffset, new Date(), t);
    const currentDate = weekDates[currentDayIndex]?.fullDate || formatDate(new Date());

    // Get month/year display from the first day of the displayed week
    const displayMonthYear = weekDates.length > 0
        ? `${weekDates[0].monthName} ${weekDates[0].year}`
        : '';

    // Navigation functions
    const goToPreviousWeek = () => setWeekOffset(prev => prev - 1);
    const goToNextWeek = () => setWeekOffset(prev => prev + 1);
    const goToToday = () => {
        setWeekOffset(0);
        // Find today's index in the week
        const todayDates = getWeekDates(weekStartDay, 0, new Date(), t);
        const todayIndex = todayDates.findIndex(d => d.isToday);
        if (todayIndex !== -1) setCurrentDayIndex(todayIndex);
    };

    // Handle calendar date selection
    const handleCalendarDayPress = (day) => {
        // day.dateString is in format 'YYYY-MM-DD'
        const selectedDate = new Date(day.dateString);
        const todayForCalc = new Date();

        // Calculate how many days difference from today
        const diffTime = selectedDate.getTime() - todayForCalc.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

        // Calculate which week offset this falls into
        const currentDayOfWeek = todayForCalc.getDay();
        let daysSinceWeekStart = currentDayOfWeek - weekStartDay;
        if (daysSinceWeekStart < 0) daysSinceWeekStart += 7;

        // Find the week that contains this date
        const newWeekOffset = Math.floor((diffDays + daysSinceWeekStart) / 7);
        setWeekOffset(newWeekOffset);

        // Find the day index within that week
        const targetWeekDates = getWeekDates(weekStartDay, newWeekOffset, new Date(), t);
        const dayIndex = targetWeekDates.findIndex(d => d.fullDate === day.dateString);
        if (dayIndex !== -1) setCurrentDayIndex(dayIndex);


        setShowCalendar(false);
    };

    // Load data on focus
    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [weekStartDay, weekOffset]),
    );

    // Load weekly totals whenever weekDates or mealPlan changes
    useEffect(() => {
        const loadWeeklyTotals = async () => {
            const totals = { calories: 0, protein: 0, carbs: 0, fat: 0 };
            let daysCount = 0;
            for (const dateInfo of weekDates) {
                const plan = await getMealPlanForDate(dateInfo.fullDate);
                const daySum = Object.values(plan).reduce(
                    (acc, meals) => {
                        const mealsArr = Array.isArray(meals) ? meals : [meals];
                        mealsArr.forEach(m => {
                            acc.calories += m?.calories || 0;
                            acc.protein += m?.protein || 0;
                            acc.carbs += m?.carbs || 0;
                            acc.fat += m?.fat || 0;
                        });
                        return acc;
                    },
                    { calories: 0, protein: 0, carbs: 0, fat: 0 },
                );
                totals.calories += daySum.calories;
                totals.protein += daySum.protein;
                totals.carbs += daySum.carbs;
                totals.fat += daySum.fat;
                // Count days that have any logged meals
                if (daySum.calories > 0 || daySum.protein > 0 || daySum.carbs > 0 || daySum.fat > 0) {
                    daysCount++;
                }
            }
            setWeeklyTotals(totals);
            setDaysWithData(daysCount);
        };
        loadWeeklyTotals();
    }, [weekDates[0]?.fullDate, mealPlan]);

    // Load meal plan when current date changes
    useEffect(() => {
        const loadMealPlan = async () => {
            const plan = await getMealPlanForDate(currentDate);
            setMealPlan(plan);

            // 1. Get slots from stored preference
            let storedKeys = [];
            try {
                storedKeys = await loadDynamicSlots(currentDate);
            } catch (e) {
                logger.warn('Failed to load dynamic slots', e);
            }

            // 2. Get slots from actual meal plan data (in case storage was cleared but data exists)
            const planKeys = Object.keys(plan);
            const basicKeys = MEAL_SLOTS.map(s => s.key);
            // Only consider extra slots if they actually contain meals
            const extraKeysFromPlan = planKeys.filter(k =>
                !basicKeys.includes(k) &&
                k.startsWith('snack') &&
                Array.isArray(plan[k]) &&
                plan[k].length > 0,
            );

            // 3. Merge stored keys and plan keys - using Set for uniqueness
            const allExtraKeys = [...new Set([...storedKeys, ...extraKeysFromPlan])];

            setDynamicSlots(prev => {
                const existingKeys = prev.map(s => s.key);

                // Determine target keys
                let targetKeys = existingKeys;
                if (allExtraKeys.length > 0) {
                    targetKeys = allExtraKeys;
                } else if (storedKeys.length === 0 && extraKeysFromPlan.length === 0) {
                    // Keep defaults
                    return prev;
                }

                const newSlotsState = targetKeys.map(key => {
                    // Use existing slot if available (preserves object identity if needed)
                    const existing = prev.find(p => p.key === key);
                    if (existing) return existing;

                    const num = parseInt(key.replace('snack', '')) || 0;
                    // Colors matching handleAddMealSlot logic + defaults
                    const colorPalette = ['#3B82F6', '#EC4899', '#8B5CF6', '#F97316', '#06B6D4', '#84CC16'];
                    const colorIndex = Math.max(0, num - 1) % colorPalette.length;

                    return {
                        key,
                        snackNum: num,
                        color: colorPalette[colorIndex],
                    };
                });

                return newSlotsState.sort((a, b) => {
                    const numA = parseInt(a.key.replace('snack', '')) || 0;
                    const numB = parseInt(b.key.replace('snack', '')) || 0;
                    return numA - numB;
                });
            });
        };
        loadMealPlan();
    }, [currentDate]);

    const loadData = async () => {
        // Load user profile for target calories and settings
        const profile = await loadUserProfile();
        if (profile?.height) {
            const settings = normalizeProfileSettings(profile.settings);
            let resolvedWeight = profile.weight;
            if (!resolvedWeight) {
                const latestWeight = await getLatestWeight();
                resolvedWeight = latestWeight?.weight;
            }

            if (resolvedWeight) {
                const age = calculateAge(profile.birthday) || 25;
                const bmr = calculateBMR(resolvedWeight, profile.height, age, profile.gender);
                const tdee = calculateTDEE(bmr, profile.activities);
                const target = tdee > 0
                    ? calculateTargetCalories(
                        tdee,
                        settings.goalPhase,
                        profile.kcalAdjustment,
                        settings.phasePercents,
                    )
                    : 0;
                setTargetCalories(target > 0 ? target : 2500);

                // Set range limiters and goal phase
                setRangeLimiters(settings.rangeLimiters || DEFAULT_RANGE_LIMITERS);
                setGoalPhase(settings.goalPhase || 'maintenance');
            } else {
                setTargetCalories(2500);
            }
        } else {
            setTargetCalories(2500);
        }

        // Load week start day setting (only on first load when weekOffset is 0)
        if (profile?.settings?.weekStartDay !== undefined && weekOffset === 0) {
            const oldWeekStartDay = weekStartDay;
            setWeekStartDay(profile.settings.weekStartDay);

            // If week start day changed, recalculate current day index
            if (oldWeekStartDay !== profile.settings.weekStartDay) {
                // Get the current date we're viewing
                const oldWeekDates = getWeekDates(oldWeekStartDay, 0, new Date(), t);
                const currentViewedDate = oldWeekDates[currentDayIndex]?.fullDate;

                // Find that same date in the new week layout
                const newWeekDates = getWeekDates(profile.settings.weekStartDay, 0, new Date(), t);
                const newIndex = newWeekDates.findIndex(d => d.fullDate === currentViewedDate);
                if (newIndex !== -1) {
                    setCurrentDayIndex(newIndex);
                } else {
                    // If date not found, default to today
                    const todayIndex = newWeekDates.findIndex(d => d.isToday);
                    if (todayIndex !== -1) setCurrentDayIndex(todayIndex);
                }
            } else if (currentDayIndex === 0) {
                // Only set to today if we're at index 0 and week start didn't change
                const currentWeekDates = getWeekDates(profile.settings.weekStartDay, 0, new Date(), t);
                const todayIndex = currentWeekDates.findIndex(d => d.isToday);
                if (todayIndex !== -1) {
                    setCurrentDayIndex(todayIndex);
                }
            }
        }

        // Load dishes
        const dishData = await loadAllDishes();
        setDishes(dishData);
    };

    const handleTabPress = (tabId) => {
        switch (tabId) {
            case 'home':
                navigation.navigate('Dashboard');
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
        }
    };

    const handleMealPress = (slotKey) => {
        setEditingSlot(slotKey);
        setShowDishPicker(true);
    };

    const handleSelectDish = async (dish) => {
        if (editingSlot) {
            await saveMealPlanItem(currentDate, editingSlot, dish.id);
            const plan = await getMealPlanForDate(currentDate);
            setMealPlan(plan);
        }
        setShowDishPicker(false);
        setEditingSlot(null);
    };

    const handleRemoveMeal = async (slotKey, dishId) => {
        await deleteMealPlanItem(currentDate, slotKey, dishId);
        const plan = await getMealPlanForDate(currentDate);
        setMealPlan(plan);
    };

    const handleDeleteSlot = (slotKey) => {
        if (Platform.OS === 'web') {
            if (window.confirm(`${t('diet.deleteCategory')}? ${t('diet.deleteCategoryMessage')}`)) {
                (async () => {
                    // Delete all meals in this slot
                    const meals = mealPlan[slotKey] || [];
                    const mealsArray = Array.isArray(meals) ? meals : [meals];

                    if (mealsArray.length > 0) {
                        for (const meal of mealsArray) {
                            if (meal.entryId) {
                                await deleteMealPlanItem(currentDate, slotKey, meal.entryId);
                            }
                        }
                    }

                    // Update UI
                    const plan = await getMealPlanForDate(currentDate);
                    setMealPlan(plan);
                    setDynamicSlots(prev => prev.filter(s => s.key !== slotKey));
                })();
            }
        } else {
            Alert.alert(
                t('diet.deleteCategory'),
                t('diet.deleteCategoryMessage'),
                [
                    { text: t('common.cancel'), style: 'cancel' },
                    {
                        text: t('common.delete'),
                        style: 'destructive',
                        onPress: async () => {
                            // Delete all meals in this slot
                            const meals = mealPlan[slotKey] || [];
                            const mealsArray = Array.isArray(meals) ? meals : [meals];

                            if (mealsArray.length > 0) {
                                for (const meal of mealsArray) {
                                    if (meal.entryId) {
                                        await deleteMealPlanItem(currentDate, slotKey, meal.entryId);
                                    }
                                }
                            }

                            // Update UI
                            const plan = await getMealPlanForDate(currentDate);
                            setMealPlan(plan);
                            setDynamicSlots(prev => {
                                const newSlots = prev.filter(s => s.key !== slotKey);
                                // Persist the new state
                                const keysToSave = newSlots.map(s => s.key);
                                saveDynamicSlots(currentDate, keysToSave).catch(e => logger.warn('Failed to persist dynamic slots', e));
                                return newSlots;
                            });
                        },
                    },
                ],
            );
        }
    };

    const handleAddMealSlot = () => {
        const maxSnackNum = dynamicSlots.reduce((max, slot) => {
            const num = parseInt(slot.key.replace('snack', '')) || 0;
            return Math.max(max, num);
        }, 0);
        const nextSnackNumber = maxSnackNum + 1;
        const newSlot = {
            key: `snack${nextSnackNumber}`,
            snackNum: nextSnackNumber,
            color: ['#8B5CF6', '#F97316', '#06B6D4', '#84CC16'][dynamicSlots.length % 4],
        };
        setDynamicSlots(prev => {
            const next = [...prev, newSlot];
            // Persist
            const keysToSave = next.map(s => s.key);
            saveDynamicSlots(currentDate, keysToSave).catch(e => logger.warn('Failed to persist dynamic slots', e));
            return next;
        });
    };

    // Calculate day totals - now handles arrays of meals per slot
    const dayTotals = Object.values(mealPlan).reduce(
        (acc, meals) => {
            // meals is now an array
            const slotTotals = (Array.isArray(meals) ? meals : [meals]).reduce(
                (slotAcc, meal) => ({
                    calories: slotAcc.calories + (meal?.calories || 0),
                    protein: slotAcc.protein + (meal?.protein || 0),
                    carbs: slotAcc.carbs + (meal?.carbs || 0),
                    fat: slotAcc.fat + (meal?.fat || 0),
                }),
                { calories: 0, protein: 0, carbs: 0, fat: 0 },
            );
            return {
                calories: acc.calories + slotTotals.calories,
                protein: acc.protein + slotTotals.protein,
                carbs: acc.carbs + slotTotals.carbs,
                fat: acc.fat + slotTotals.fat,
            };
        },
        { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );

    const dynamicStyles = {
        container: { flex: 1, backgroundColor: colors.background },
        header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
        planTitle: { fontSize: 24, fontWeight: 'bold', color: colors.text },
        editButton: { fontSize: 16, color: colors.primary, fontWeight: '500' },
    };

    // Helper to check if value is within range
    const isTargetHit = (current, target, tolerance) => {
        return Math.abs(current - target) <= tolerance;
    };

    // Determine colors for targets
    const getTargetColor = (current, target, tolerance) => {
        if (isTargetHit(current, target, tolerance)) return colors.success || '#22C55E'; // Green if hit
        if (current > target + tolerance) return colors.error || '#EF4444'; // Red if over
        return colors.textSecondary; // Default if under
    };

    const calorieTolerance = rangeLimiters[goalPhase] !== undefined ? rangeLimiters[goalPhase] : 100;
    const macroTolerance = 0.1; // 10% tolerance for macros

    const calorieColor = getTargetColor(dayTotals.calories, targetCalories, calorieTolerance);
    const proteinColor = isTargetHit(dayTotals.protein, targetMacros.protein, targetMacros.protein * macroTolerance) ? (colors.success || '#22C55E') : colors.text;
    const carbsColor = isTargetHit(dayTotals.carbs, targetMacros.carbs, targetMacros.carbs * macroTolerance) ? (colors.success || '#22C55E') : colors.text;
    const fatColor = isTargetHit(dayTotals.fat, targetMacros.fat, targetMacros.fat * macroTolerance) ? (colors.success || '#22C55E') : colors.text;

    // Weekly average colors (compare averages against daily targets)
    const weeklyAvgCalorieColor = getTargetColor(weeklyAvg.calories, weeklyAvgTargetCalories, calorieTolerance);
    const weeklyAvgProteinColor = isTargetHit(weeklyAvg.protein, weeklyAvgTargetMacros.protein, weeklyAvgTargetMacros.protein * macroTolerance) ? (colors.success || '#22C55E') : colors.text;
    const weeklyAvgCarbsColor = isTargetHit(weeklyAvg.carbs, weeklyAvgTargetMacros.carbs, weeklyAvgTargetMacros.carbs * macroTolerance) ? (colors.success || '#22C55E') : colors.text;
    const weeklyAvgFatColor = isTargetHit(weeklyAvg.fat, weeklyAvgTargetMacros.fat, weeklyAvgTargetMacros.fat * macroTolerance) ? (colors.success || '#22C55E') : colors.text;

    return (
        <SafeAreaView style={dynamicStyles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            {/* Header with Title, Preset Menu, and View Toggle */}
            <View style={dynamicStyles.header}>
                <Text style={dynamicStyles.planTitle}>{t('diet.mealPlanner')}</Text>
                <TouchableOpacity
                    onPress={() => setShowPresetMenu(true)}
                    activeOpacity={0.7}
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingVertical: 6,
                        paddingHorizontal: 10,
                        backgroundColor: colors.primary + '12',
                        borderRadius: 20,
                        borderWidth: 1,
                        borderColor: colors.primary + '30',
                    }}
                >
                    <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <Circle cx="12" cy="5" r="2.5" fill={colors.primary} />
                        <Circle cx="12" cy="12" r="2.5" fill={colors.primary} />
                        <Circle cx="12" cy="19" r="2.5" fill={colors.primary} />
                    </Svg>
                    <Text style={{ fontSize: 13, color: colors.primary, fontWeight: '600' }}>{t('diet.presets')}</Text>
                </TouchableOpacity>
            </View>

            {/* Week Navigation */}
            <View style={styles.weekNavigation}>
                {/* Left Arrow */}
                <TouchableOpacity style={styles.weekNavButton} onPress={goToPreviousWeek}>
                    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                        <Path d="M15 18L9 12L15 6" stroke={colors.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                </TouchableOpacity>

                {/* Month/Year Display (tap to go to today) */}
                <TouchableOpacity style={styles.monthYearButton} onPress={goToToday}>
                    <Text style={[styles.monthYearText, { color: colors.text }]}>{displayMonthYear}</Text>
                    {weekOffset !== 0 && (
                        <Text style={[styles.todayHint, { color: colors.primary }]}>{t('diet.today')}</Text>
                    )}
                </TouchableOpacity>

                {/* Right Arrow */}
                <TouchableOpacity style={styles.weekNavButton} onPress={goToNextWeek}>
                    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                        <Path d="M9 18L15 12L9 6" stroke={colors.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                </TouchableOpacity>

                {/* Calendar Button */}
                <TouchableOpacity style={[styles.calendarButton, { backgroundColor: colors.surface }]} onPress={() => setShowCalendar(true)}>
                    <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                        <Rect x="3" y="4" width="18" height="18" rx="2" stroke={colors.primary} strokeWidth="2" />
                        <Path d="M16 2V6M8 2V6M3 10H21" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" />
                        <Circle cx="12" cy="16" r="1.5" fill={colors.primary} />
                    </Svg>
                </TouchableOpacity>
            </View>

            {/* Day Tabs */}
            <View style={[styles.dayTabs, { backgroundColor: colors.background }]}>
                {weekDates.map((dateInfo, index) => {
                    const isSelected = index === currentDayIndex;
                    return (
                        <TouchableOpacity
                            key={dateInfo.fullDate}
                            style={[
                                styles.dayTab,
                                isSelected && [styles.dayTabSelected, { borderColor: colors.primary, backgroundColor: colors.surface }],
                                dateInfo.isToday && !isSelected && { borderBottomWidth: 2, borderBottomColor: colors.primary },
                            ]}
                            onPress={() => setCurrentDayIndex(index)}
                        >
                            <Text style={[styles.dayTabLabel, { color: colors.textSecondary }, isSelected && { color: colors.text }]}>
                                {dateInfo.dayLabel}
                            </Text>
                            <Text style={[styles.dayTabDate, { color: colors.textSecondary }, isSelected && { color: colors.text }, dateInfo.isToday && { color: colors.primary }]}>
                                {dateInfo.dayNumber}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Daily & Weekly Target - Side by Side */}
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 4 }}>
                {/* Daily Goal */}
                <View style={[styles.dailyTarget, { backgroundColor: colors.surface, flexDirection: 'column', alignItems: 'stretch', flex: 1, marginHorizontal: 0 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 6 }}>
                        <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <Circle cx="12" cy="12" r="10" stroke={colors.primary} strokeWidth="2" />
                            <Circle cx="12" cy="12" r="6" stroke={colors.primary} strokeWidth="2" />
                            <Circle cx="12" cy="12" r="2" fill={colors.primary} />
                        </Svg>
                        <Text style={[styles.dailyTargetLabel, { color: colors.primary, fontSize: 13 }]}>{t('diet.dailyGoal')}</Text>
                    </View>
                    <Text style={[styles.dailyTargetValue, { color: colors.textSecondary, fontSize: 13, marginBottom: 6 }]}>
                        <Text style={{ color: calorieColor, fontWeight: 'bold' }}>{Math.round(dayTotals.calories)}</Text>
                        <Text style={{ color: colors.textSecondary }}> / </Text>
                        {targetCalories} kcal
                        {isTargetHit(dayTotals.calories, targetCalories, calorieTolerance) && (
                            <Text style={{ fontSize: 13 }}> ✅</Text>
                        )}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                            <Text style={{ fontWeight: 'bold', color: colors.primary }}>P: </Text>
                            <Text style={{ color: proteinColor, fontWeight: proteinColor === (colors.success || '#22C55E') ? 'bold' : 'normal' }}>{Math.round(dayTotals.protein)}</Text>
                            /{targetMacros.protein}g
                        </Text>
                        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                            <Text style={{ fontWeight: 'bold', color: colors.primary }}>C: </Text>
                            <Text style={{ color: carbsColor, fontWeight: carbsColor === (colors.success || '#22C55E') ? 'bold' : 'normal' }}>{Math.round(dayTotals.carbs)}</Text>
                            /{targetMacros.carbs}g
                        </Text>
                        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                            <Text style={{ fontWeight: 'bold', color: colors.primary }}>F: </Text>
                            <Text style={{ color: fatColor, fontWeight: fatColor === (colors.success || '#22C55E') ? 'bold' : 'normal' }}>{Math.round(dayTotals.fat)}</Text>
                            /{targetMacros.fat}g
                        </Text>
                    </View>
                </View>

                {/* Weekly Average */}
                <View style={[styles.dailyTarget, { backgroundColor: colors.surface, flexDirection: 'column', alignItems: 'stretch', flex: 1, marginHorizontal: 0 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 6 }}>
                        <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <Rect x="3" y="4" width="18" height="18" rx="2" stroke={colors.primary} strokeWidth="2" />
                            <Path d="M16 2V6M8 2V6M3 10H21" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" />
                            <Path d="M7 14H17M7 18H13" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" />
                        </Svg>
                        <Text style={[styles.dailyTargetLabel, { color: colors.primary, fontSize: 13 }]}>{t('diet.weeklyAvg')}</Text>
                    </View>
                    <Text style={[styles.dailyTargetValue, { color: colors.textSecondary, fontSize: 13, marginBottom: 6 }]}>
                        <Text style={{ color: weeklyAvgCalorieColor, fontWeight: 'bold' }}>{Math.round(weeklyAvg.calories)}</Text>
                        <Text style={{ color: colors.textSecondary }}> / </Text>
                        {weeklyAvgTargetCalories} kcal
                        {isTargetHit(weeklyAvg.calories, weeklyAvgTargetCalories, calorieTolerance) && (
                            <Text style={{ fontSize: 13 }}> ✅</Text>
                        )}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                            <Text style={{ fontWeight: 'bold', color: colors.primary }}>P: </Text>
                            <Text style={{ color: weeklyAvgProteinColor, fontWeight: weeklyAvgProteinColor === (colors.success || '#22C55E') ? 'bold' : 'normal' }}>{Math.round(weeklyAvg.protein)}</Text>
                            /{weeklyAvgTargetMacros.protein}g
                        </Text>
                        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                            <Text style={{ fontWeight: 'bold', color: colors.primary }}>C: </Text>
                            <Text style={{ color: weeklyAvgCarbsColor, fontWeight: weeklyAvgCarbsColor === (colors.success || '#22C55E') ? 'bold' : 'normal' }}>{Math.round(weeklyAvg.carbs)}</Text>
                            /{weeklyAvgTargetMacros.carbs}g
                        </Text>
                        <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                            <Text style={{ fontWeight: 'bold', color: colors.primary }}>F: </Text>
                            <Text style={{ color: weeklyAvgFatColor, fontWeight: weeklyAvgFatColor === (colors.success || '#22C55E') ? 'bold' : 'normal' }}>{Math.round(weeklyAvg.fat)}</Text>
                            /{weeklyAvgTargetMacros.fat}g
                        </Text>
                    </View>
                </View>
            </View>

            {/* Meals List */}
            <ScrollView
                style={styles.mealsScrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.mealsContent}
            >
                {[...MEAL_SLOTS, ...dynamicSlots].map((slot) => {
                    const meals = mealPlan[slot.key] || [];
                    // Ensure meals is always an array
                    const mealsArray = Array.isArray(meals) ? meals : [meals];

                    return (
                        <View key={slot.key} style={styles.mealSection}>
                            {/* Section header with label and add button */}
                            <View style={styles.mealSectionHeader}>
                                <Text style={[styles.mealSectionLabel, { color: colors.textSecondary }]}>{slot.labelKey ? t(slot.labelKey) : t('diet.mealSlots.snack', { num: slot.snackNum })}</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    {/* DELETE BUTTON FOR SNACKS - Right side, next to Add button */}
                                    {slot.key.startsWith('snack') && (
                                        <TouchableOpacity
                                            onPress={() => handleDeleteSlot(slot.key)}
                                            style={{ padding: 12, marginRight: 4 }} // Grouped with Add button
                                            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }} // Larger hit area
                                        >
                                            <TrashIcon color={colors.textSecondary} />
                                        </TouchableOpacity>
                                    )}

                                    <TouchableOpacity
                                        style={[styles.addMealIconButton, { backgroundColor: colors.primary + '20' }]}
                                        onPress={() => handleMealPress(slot.key)}
                                        activeOpacity={0.7}
                                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                    >
                                        <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                            <Path d="M12 5V19M5 12H19" stroke={colors.primary} strokeWidth="3" strokeLinecap="round" />
                                        </Svg>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* Render all dishes in this slot */}
                            {mealsArray.length > 0 ? (
                                mealsArray.map((meal) => (
                                    <TouchableOpacity
                                        key={meal.entryId || `${slot.key}-${meal.dishId}-${Math.random()}`}
                                        style={[styles.mealCard, { backgroundColor: colors.surface, marginBottom: 8 }]}
                                        activeOpacity={0.7}
                                    >
                                        <FoodIcon color={slot.color} />
                                        <View style={styles.mealCardContent}>
                                            <Text style={[styles.mealCardName, { color: colors.text }]}>{meal.dishName}</Text>
                                            <Text style={[styles.mealCardDetails, { color: colors.textSecondary }]}>
                                                {Math.round(meal.calories)} kcal • {Math.round(meal.protein)}g {t('common.protein')}
                                            </Text>
                                        </View>
                                        <TouchableOpacity
                                            style={[styles.deleteButton, { padding: 16 }]}
                                            onPress={() => handleRemoveMeal(slot.key, meal.entryId)}
                                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                        >
                                            {/* Changed to Light Grey */}
                                            <CloseIcon color={'#A0A0A0'} />
                                        </TouchableOpacity>
                                    </TouchableOpacity>
                                ))
                            ) : (
                                <Text style={[styles.emptySlotText, { color: colors.textMuted }]}>{t('diet.noMealsAdded')}</Text>
                            )}
                        </View>
                    );
                })}

                {/* Spacer for FAB */}
                <View style={{ height: 140 }} />
            </ScrollView>

            {/* Floating Add Button */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={handleAddMealSlot}
                activeOpacity={0.8}
            >
                <PlusIcon color={colors.background} />
            </TouchableOpacity>

            {/* Dish Picker Modal */}
            <Modal
                visible={showDishPicker}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowDishPicker(false)}
            >
                <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
                    <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: colors.surfaceLight }]}>
                            <Text style={[styles.modalTitle, { color: colors.text }]}>
                                {t('diet.selectDishFor', { slot: editingSlot ? (MEAL_SLOTS.find(s => s.key === editingSlot)?.labelKey ? t(MEAL_SLOTS.find(s => s.key === editingSlot).labelKey) : editingSlot) : '' })}
                            </Text>
                            <TouchableOpacity onPress={() => setShowDishPicker(false)}>
                                <CloseIcon color={colors.text} />
                            </TouchableOpacity>
                        </View>

                        {dishes.length === 0 ? (
                            <View style={styles.emptyPicker}>
                                <Text style={[styles.emptyPickerText, { color: colors.textSecondary }]}>
                                    {t('diet.noDishesAvailable')}
                                </Text>
                            </View>
                        ) : (
                            <FlatList
                                data={dishes}
                                keyExtractor={(item) => item.id.toString()}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        style={[styles.dishPickerItem, { borderBottomColor: colors.surfaceLight }]}
                                        onPress={() => handleSelectDish(item)}
                                    >
                                        <FoodIcon color={colors.primary} />
                                        <View style={styles.dishPickerInfo}>
                                            <Text style={[styles.dishPickerName, { color: colors.text }]}>{item.name}</Text>
                                            <Text style={[styles.dishPickerMacros, { color: colors.textSecondary }]}>
                                                {Math.round(item.totalCalories)} kcal • {Math.round(item.totalProtein)}g P • {Math.round(item.totalCarbs)}g C • {Math.round(item.totalFat)}g F
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                )}
                                showsVerticalScrollIndicator={false}
                            />
                        )}
                    </View>
                </View>
            </Modal>

            {/* Calendar Modal */}
            <Modal
                visible={showCalendar}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowCalendar(false)}
            >
                <TouchableOpacity
                    style={styles.calendarModalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowCalendar(false)}
                >
                    <View
                        style={[styles.calendarModalContent, { backgroundColor: colors.surface }]}
                        onStartShouldSetResponder={() => true}
                    >
                        {/* Custom Calendar */}
                        {(() => {
                            // Calendar state (local to modal render)
                            const [calendarMonth, setCalendarMonth] = useState(weekDates[currentDayIndex]?.month ?? new Date().getMonth());
                            const [calendarYear, setCalendarYear] = useState(weekDates[currentDayIndex]?.year ?? new Date().getFullYear());

                            const prevMonth = () => {
                                if (calendarMonth === 0) {
                                    setCalendarMonth(11);
                                    setCalendarYear(calendarYear - 1);
                                } else {
                                    setCalendarMonth(calendarMonth - 1);
                                }
                            };

                            const nextMonth = () => {
                                if (calendarMonth === 11) {
                                    setCalendarMonth(0);
                                    setCalendarYear(calendarYear + 1);
                                } else {
                                    setCalendarMonth(calendarMonth + 1);
                                }
                            };

                            // Get days in month
                            const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
                            const firstDayOfMonth = new Date(calendarYear, calendarMonth, 1).getDay();
                            // Adjust for weekStartDay
                            let startOffset = firstDayOfMonth - weekStartDay;
                            if (startOffset < 0) startOffset += 7;

                            const calendarDays = [];
                            // Empty cells for offset
                            for (let i = 0; i < startOffset; i++) {
                                calendarDays.push({ day: null, key: `empty-${i}` });
                            }
                            // Actual days
                            for (let d = 1; d <= daysInMonth; d++) {
                                const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                                const isToday = dateStr === formatDate(new Date());
                                const isSelected = dateStr === currentDate;
                                calendarDays.push({ day: d, dateStr, isToday, isSelected, key: `day-${d}` });
                            }

                            return (
                                <View>
                                    {/* Calendar Header */}
                                    <View style={styles.calendarHeader}>
                                        <TouchableOpacity onPress={prevMonth} style={styles.calendarArrow}>
                                            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                                                <Path d="M15 18L9 12L15 6" stroke={colors.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </Svg>
                                        </TouchableOpacity>
                                        <Text style={[styles.calendarMonthText, { color: colors.text }]}>
                                            {t(`diet.monthNames.${calendarMonth}`)} {calendarYear}
                                        </Text>
                                        <TouchableOpacity onPress={nextMonth} style={styles.calendarArrow}>
                                            <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                                                <Path d="M9 18L15 12L9 6" stroke={colors.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </Svg>
                                        </TouchableOpacity>
                                    </View>

                                    {/* Day Labels */}
                                    <View style={styles.calendarDayLabels}>
                                        {[...Array(7)].map((_, i) => {
                                            const dayIndex = (weekStartDay + i) % 7;
                                            return (
                                                <Text key={i} style={[styles.calendarDayLabel, { color: colors.textSecondary }]}>
                                                    {t(`diet.dayLabels.${dayIndex}`)}
                                                </Text>
                                            );
                                        })}
                                    </View>

                                    {/* Calendar Grid */}
                                    <View style={styles.calendarGrid}>
                                        {calendarDays.map((item) => (
                                            <TouchableOpacity
                                                key={item.key}
                                                style={[
                                                    styles.calendarDayCell,
                                                    item.isSelected && { backgroundColor: colors.primary, borderRadius: 20 },
                                                    item.isToday && !item.isSelected && { borderWidth: 1, borderColor: colors.primary, borderRadius: 20 },
                                                ]}
                                                onPress={() => item.day && handleCalendarDayPress({ dateString: item.dateStr })}
                                                disabled={!item.day}
                                            >
                                                {item.day && (
                                                    <Text style={[
                                                        styles.calendarDayText,
                                                        { color: colors.text },
                                                        item.isSelected && { color: '#000', fontWeight: 'bold' },
                                                        item.isToday && !item.isSelected && { color: colors.primary, fontWeight: '600' },
                                                    ]}>
                                                        {item.day}
                                                    </Text>
                                                )}
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            );
                        })()}

                        <TouchableOpacity
                            style={[styles.calendarCloseButton, { backgroundColor: colors.primary }]}
                            onPress={() => setShowCalendar(false)}
                        >
                            <Text style={styles.calendarCloseButtonText}>Schließen</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Bottom Navigation */}
            <BottomNav activeTab="planner" onTabPress={handleTabPress} />

            {/* Preset Menu Modal */}
            <PresetMenuModal
                visible={showPresetMenu}
                onClose={() => setShowPresetMenu(false)}
                weekDates={weekDates}
                onPresetLoaded={async () => {
                    const plan = await getMealPlanForDate(currentDate);
                    setMealPlan(plan);
                }}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    // Week Navigation
    weekNavigation: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    weekNavButton: {
        padding: 8,
    },
    monthYearButton: {
        flex: 1,
        alignItems: 'center',
    },
    monthYearText: {
        fontSize: 18,
        fontWeight: '600',
    },
    todayHint: {
        fontSize: 12,
        marginTop: 2,
    },
    calendarButton: {
        padding: 10,
        borderRadius: 10,
    },

    // Calendar Modal
    calendarModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    calendarModalContent: {
        width: '90%',
        maxWidth: 400,
        borderRadius: 16,
        padding: 16,
    },
    calendarCloseButton: {
        marginTop: 12,
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    calendarCloseButtonText: {
        color: '#000',
        fontWeight: '600',
        fontSize: 16,
    },
    calendarHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    calendarArrow: {
        padding: 8,
    },
    calendarMonthText: {
        fontSize: 18,
        fontWeight: '600',
    },
    calendarDayLabels: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 4,
    },
    calendarDayLabel: {
        width: '14.28%',
        textAlign: 'center',
        fontSize: 13,
        fontWeight: '500',
        paddingVertical: 4,
    },
    calendarGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    calendarDayCell: {
        width: '14.28%',
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    calendarDayText: {
        fontSize: 16,
        lineHeight: 20,
    },

    // Day Tabs
    dayTabs: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        paddingVertical: 8,
        justifyContent: 'space-between',
    },
    dayTab: {
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderRadius: 12,
        minWidth: (SCREEN_WIDTH - 24) / 7 - 4,
    },
    dayTabSelected: {
        borderWidth: 1,
    },
    dayTabLabel: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 4,
    },
    dayTabDate: {
        fontSize: 20,
        fontWeight: 'bold',
    },

    // Daily Target
    dailyTarget: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 12,
    },
    dailyTargetLabel: {
        fontSize: 14,
        fontWeight: '600',
    },
    dailyTargetValue: {
        fontSize: 16,
    },
    dailyTargetCurrent: {
        fontWeight: 'bold',
    },
    dailyTargetSeparator: {},

    // Meals
    mealsScrollView: {
        flex: 1,
    },
    mealsContent: {
        paddingHorizontal: 20,
        paddingTop: 16,
    },
    mealSection: {
        marginBottom: 16,
    },
    mealSectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    mealSectionLabel: {
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 1,
    },
    addMealIconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptySlotText: {
        fontSize: 13,
        fontStyle: 'italic',
        paddingVertical: 8,
    },
    mealCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        padding: 12,
    },
    mealCardContent: {
        flex: 1,
        marginLeft: 12,
    },
    mealCardName: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    mealCardDetails: {
        fontSize: 13,
    },
    deleteButton: {
        padding: 8,
        marginLeft: 8,
    },
    mealCardEmpty: {
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderStyle: 'dashed',
    },
    mealCardEmptyText: {
        fontSize: 14,
    },

    // Food Icon
    foodIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // FAB
    fab: {
        position: 'absolute',
        right: 20,
        bottom: 140,
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },

    // Modal styles
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '80%',
        paddingBottom: 40,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    emptyPicker: {
        padding: 40,
        alignItems: 'center',
    },
    emptyPickerText: {
        textAlign: 'center',
        fontStyle: 'italic',
        lineHeight: 22,
    },
    dishPickerItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
    },
    dishPickerInfo: {
        flex: 1,
        marginLeft: 12,
    },
    dishPickerName: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 4,
    },
    dishPickerMacros: {
        fontSize: 13,
    },
});

export default DietScreen;
