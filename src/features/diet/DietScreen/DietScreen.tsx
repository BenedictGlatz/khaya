/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import { TOP_FADE_HEIGHT, MEAL_SLOT_ORDER, FLOATING_BUTTON_BOTTOM, FLOATING_BUTTON_CLEARANCE } from '@core/constants';
import type { Dish, MealPlanEntry, MealSlot } from '@core/storage/types';
import { MONTH_KEYS, toLocalISODate } from '@core/utils/dates';
import { confirmAlert } from '@core/utils/confirmAlert';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import WeekNavigator from '@features/diet/WeekNavigator';
import DayTabs from '@features/diet/DayTabs';
import WeekSwipeArea from '@features/diet/WeekSwipeArea';
import TargetSummaryCard from '@features/diet/TargetSummaryCard';
import MealSlotSection from '@features/diet/MealSlotSection';
import DishPickerModal from '@features/diet/DishPickerModal';
import PortionSliderModal from '@features/diet/PortionSliderModal';
import OneOffMealModal from '@features/diet/OneOffMealModal';
import CalendarModal from '@features/diet/CalendarModal';
import PresetMenuModal from '@features/diet/PresetMenuModal';
import { MoreIcon } from '@features/diet/DietIcons';
import { PlusIcon } from '@shared/icons';
import { isMainMealSlot, toPlannerSlot } from '@features/diet/mealSlots';
import { eatenState, sumDay } from '@features/diet/plannerTotals';
import EatenCheckbox from '@features/diet/EatenCheckbox';
import { usePlannerProfile } from './usePlannerProfile';
import { usePlannerWeek } from './usePlannerWeek';
import { useDayPlan } from './useDayPlan';
import { useWeekAverage } from './useWeekAverage';
import { useMealPreps } from './useMealPreps';
import strings from './DietScreen.i18n';

// Alpha suffixes for the tinted presets button.
const PRESETS_BUTTON_FILL_ALPHA = '12';
const PRESETS_BUTTON_BORDER_ALPHA = '30';

/** Which dialog is open, if any. */
type OpenDialog = 'calendar' | 'presets' | null;

/**
 * The meal planner: a week of days, the selected day's meals by slot, and the
 * day's and week's totals against their targets. Dishes are added per slot;
 * snack slots are added with the floating button and deleted per day.
 * @returns Rendered planner screen
 */
const DietScreen = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
    const [pickingFor, setPickingFor] = useState<MealSlot | null>(null);
    // The planned meal whose portions are being set on the slider.
    const [portionsFor, setPortionsFor] = useState<MealPlanEntry | null>(null);
    // The slot a one-off meal is being entered for.
    const [oneOffFor, setOneOffFor] = useState<MealSlot | null>(null);

    const { weekStartDay, targets, calorieTolerance, dishes, ingredients } = usePlannerProfile();
    const plannerWeek = usePlannerWeek(weekStartDay);
    const { week, selectedDate } = plannerWeek;
    const day = useDayPlan(selectedDate);
    const weekTotals = useWeekAverage(week.map(weekDay => weekDay.date), day.plan);
    const prepRoles = useMealPreps(selectedDate, dishes, day.plan);

    const slotLabel = (slot: MealSlot): string => {
        if (isMainMealSlot(slot)) return t(slot);
        return t('snack', { num: toPlannerSlot(slot).snackNumber });
    };

    const firstDay = week[0];
    const weekTitle = firstDay ? `${t(`common:monthLong_${MONTH_KEYS[firstDay.monthIndex] ?? 'jan'}`)} ${firstDay.year}` : '';


    const handleSelectDish = async (dish: Dish): Promise<void> => {
        if (pickingFor) await day.addDish(pickingFor, dish.id);
        setPickingFor(null);
    };

    const handleDeleteSnack = (slot: MealSlot): void => {
        confirmAlert(t('deleteCategory'), t('deleteCategoryMessage'), () => {
            void day.deleteSnack(slot);
        });
    };

    const slots = [...MEAL_SLOT_ORDER, ...day.snackKeys].map(toPlannerSlot);

    // The day's and the week's check boxes tick all their meals off, or all back
    // when every one is ticked already (#245). The day's acts at once; the week's
    // asks first, since it overrides the ticks set one by one.
    const dayState = eatenState(Object.values(day.plan).flat());
    const weekState = eatenState(weekTotals.meals);
    const handleWeekCheck = (): void => {
        const entryIds = weekTotals.meals.map(meal => meal.entryId);
        const open = weekTotals.meals.filter(meal => !meal.consumedAt).length;
        if (weekState === 'all') {
            confirmAlert(t('untickWeekTitle'), t('untickWeekMessage', { count: entryIds.length }), () => {
                void day.setMealsEaten(entryIds, false);
            }, t('untickWeekConfirm'));
        } else {
            confirmAlert(t('tickWeekTitle'), t('tickWeekMessage', { count: entryIds.length, open }), () => {
                void day.setMealsEaten(entryIds, true);
            }, t('tickWeekConfirm'));
        }
    };
    const dayCheckbox = dayState === 'empty' ? null : (
        <EatenCheckbox state={dayState} label={dayState === 'all' ? t('untickDay') : t('tickDay')} onToggle={() => { void day.setDayEaten(dayState !== 'all'); }} testID="planner-day-check" />
    );
    const weekCheckbox = weekState === 'empty' ? null : (
        <EatenCheckbox state={weekState} label={weekState === 'all' ? t('untickWeekTitle') : t('tickWeekTitle')} onToggle={handleWeekCheck} testID="planner-week-check" />
    );

    return (
        <SafeAreaView testID="screen-diet" edges={TAB_SCREEN_EDGES} style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            {/*
              One scroll view for the whole planner. Its first child, the week and the
              targets, is a sticky header: it stays pinned at the top while the meals
              scroll below it, and a swipe that starts on it scrolls the meals too.
            */}
            <ScrollView testID="planner-scroll" style={styles.scroll} stickyHeaderIndices={[0]} showsVerticalScrollIndicator={false}>
                <View style={styles.pinnedTop}>
                    <View style={styles.header}>
                        <Text style={styles.title}>{t('mealPlanner')}</Text>
                        <TouchableOpacity style={styles.presetsButton} onPress={() => setOpenDialog('presets')} activeOpacity={0.7} accessibilityRole="button" testID="planner-presets">
                            <MoreIcon color={colors.primaryText} />
                            <Text style={styles.presetsText}>{t('presets')}</Text>
                        </TouchableOpacity>
                    </View>

                    {/* The month row stays; only the day row below it slides from week to week. */}
                    <WeekNavigator
                        title={weekTitle}
                        isAwayFromToday={plannerWeek.weekOffset !== 0}
                        onPrevious={plannerWeek.previousWeek}
                        onNext={plannerWeek.nextWeek}
                        onToday={plannerWeek.goToToday}
                        onOpenCalendar={() => setOpenDialog('calendar')}
                    />

                    <WeekSwipeArea
                        onPrevious={plannerWeek.previousWeek}
                        onNext={plannerWeek.nextWeek}
                        weekKey={firstDay?.date ?? ''}
                        renderWeek={step => (
                            <DayTabs
                                week={step === 0 ? week : plannerWeek.weekAt(step)}
                                selectedIndex={plannerWeek.dayIndex}
                                onSelect={plannerWeek.selectDay}
                            />
                        )}
                    />

                    <View style={styles.targetRow}>
                        <TargetSummaryCard title={t('dailyGoal')} icon="day" totals={sumDay(day.plan)} targets={targets} calorieTolerance={calorieTolerance} checkbox={dayCheckbox} testID="planner-day" />
                        <TargetSummaryCard title={t('weeklyGoal')} icon="week" totals={weekTotals.average} targets={targets} calorieTolerance={calorieTolerance} checkbox={weekCheckbox} testID="planner-week" />
                    </View>
                </View>

                <View style={styles.mealsContent}>
                    {slots.map(slot => (
                        <MealSlotSection
                            key={slot.key}
                            label={slotLabel(slot.key)}
                            color={slot.color}
                            meals={day.plan[slot.key] ?? []}
                            onAddDish={() => setPickingFor(slot.key)}
                            onDelete={slot.snackNumber !== null ? () => handleDeleteSnack(slot.key) : undefined}
                            onToggleEaten={meal => { void day.toggleEaten(meal); }}
                            onEditServings={setPortionsFor}
                            onRemoveMeal={meal => { void day.removeMeal(slot.key, meal.entryId); }}
                            prepRoles={prepRoles}
                            ingredients={ingredients}
                            onSetFreshlyCooked={(meal, freshlyCooked) => { void day.setFreshlyCooked(meal, freshlyCooked); }}
                        />
                    ))}
                    <View style={styles.floatingButtonClearance} />
                </View>
            </ScrollView>

            <TouchableOpacity style={styles.floatingButton} onPress={day.addSnack} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={t('addSnack')}>
                <PlusIcon color={colors.onPrimary} size={28} strokeWidth={2.5} />
            </TouchableOpacity>


            <PortionSliderModal
                meal={portionsFor}
                dish={dishes.find(dish => dish.id === portionsFor?.dishId)}
                ingredients={ingredients}
                onClose={() => setPortionsFor(null)}
                onSave={(portions, tuning) => {
                    if (portionsFor) void day.saveMeal(portionsFor, portions, tuning);
                    setPortionsFor(null);
                }}
            />

            <DishPickerModal
                visible={pickingFor !== null}
                slotLabel={pickingFor ? slotLabel(pickingFor) : ''}
                dishes={dishes}
                onSelect={dish => { void handleSelectDish(dish); }}
                onOneOff={() => {
                    setOneOffFor(pickingFor);
                    setPickingFor(null);
                }}
                onClose={() => setPickingFor(null)}
            />
            <OneOffMealModal
                visible={oneOffFor !== null}
                slotLabel={oneOffFor ? slotLabel(oneOffFor) : ''}
                onClose={() => setOneOffFor(null)}
                onSave={meal => {
                    if (oneOffFor) void day.addOneOff(oneOffFor, meal);
                    setOneOffFor(null);
                }}
            />
            <CalendarModal
                visible={openDialog === 'calendar'}
                weekStartDay={weekStartDay}
                selectedDate={selectedDate}
                todayDate={toLocalISODate(new Date())}
                onSelectDate={plannerWeek.goToDate}
                onClose={() => setOpenDialog(null)}
            />
            <PresetMenuModal
                visible={openDialog === 'presets'}
                week={week}
                onClose={() => setOpenDialog(null)}
                onPresetLoaded={() => { void day.reload(); }}
            />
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
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 12,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.text,
    },
    presetsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 20,
        borderWidth: 1,
        backgroundColor: colors.primary + PRESETS_BUTTON_FILL_ALPHA,
        borderColor: colors.primary + PRESETS_BUTTON_BORDER_ALPHA,
    },
    presetsText: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.primaryText,
    },
    targetRow: {
        flexDirection: 'row',
        gap: 8,
        paddingHorizontal: 16,
        marginTop: 4,
    },
    scroll: {
        flex: 1,
    },
    // Opaque, so the meals scrolling up disappear behind the pinned top.
    pinnedTop: {
        backgroundColor: colors.background,
        paddingBottom: 16,
    },
    mealsContent: {
        paddingHorizontal: 20,
    },
    floatingButtonClearance: {
        height: FLOATING_BUTTON_CLEARANCE,
    },
    floatingButton: {
        position: 'absolute',
        right: 20,
        bottom: FLOATING_BUTTON_BOTTOM,
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
        backgroundColor: colors.primary,
    },
});

export default DietScreen;
