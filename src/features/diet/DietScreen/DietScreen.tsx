/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, View, StyleSheet, ScrollView, StatusBar, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { TOP_FADE_HEIGHT, FLOATING_BUTTON_CLEARANCE } from '@core/constants';
import type { Dish, MealPlanEntry, MealSlot } from '@core/storage/types';
import { MONTH_KEYS, toLocalISODate } from '@core/utils/dates';
import { confirmAlert } from '@core/utils/confirmAlert';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import WeekNavigator from '@features/diet/WeekNavigator';
import DayTabs from '@features/diet/DayTabs';
import SwipePages from '@shared/SwipePages';
import PlanTargetCard from '@features/diet/PlanTargetCard';
import type { PlanTargetView } from '@features/diet/PlanTargetCard';
import MealSlotSection from '@features/diet/MealSlotSection';
import { useUsualMeals } from '@shared/useUsualMeals';
import { useDragReorder } from '@shared/useDragReorder';
import DishPickerModal from '@features/diet/DishPickerModal';
import PortionSliderModal from '@features/diet/PortionSliderModal';
import OneOffMealModal from '@features/diet/OneOffMealModal';
import CalendarModal from '@features/diet/CalendarModal';
import AddSnackSheet from '@features/diet/AddSnackSheet';
import MicronutrientSheet from '@features/diet/MicronutrientSheet';
import PresetMenuModal from '@features/diet/PresetMenuModal';
import { AppleIcon, LayersIcon } from '@features/diet/DietIcons';
import ScreenHeader from '@shared/ScreenHeader';
import IconButton from '@shared/IconButton';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import { SUPPLEMENTS_SLOT } from '@core/constants';
import { isMainMealSlot } from '@core/utils/mealSlotOrder';
import { toPlannerSlot } from '@features/diet/mealSlots';
import { eatenState, sumDay } from '@features/diet/plannerTotals';
import { averageTargets } from '@core/calculations';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import { usePlannerProfile } from './usePlannerProfile';
import { usePlannerWeek } from './usePlannerWeek';
import { useDayPlan } from './useDayPlan';
import { useWeekAverage } from './useWeekAverage';
import { useMealPreps } from './useMealPreps';
import strings from './DietScreen.i18n';
import TopFade from '@shared/TopFade';

/** Which dialog is open, if any. */
type OpenDialog = 'calendar' | 'presets' | 'addSnack' | 'micronutrients' | null;

/**
 * The meal planner: a week of days, the selected day's meals by slot, and the
 * day's and week's totals against their targets. Dishes are added per slot;
 * snack slots are added with the line under the last meal, to one day or the whole week,
 * and deleted per day.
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
    // The slot of that meal, so its sheet can take it out of the plan.
    const [portionsSlot, setPortionsSlot] = useState<MealSlot | null>(null);
    // The slot a one-off meal is being entered for.
    const [oneOffFor, setOneOffFor] = useState<MealSlot | null>(null);
    // Whether the target card sums up the selected day or the week.
    const [targetView, setTargetView] = useState<PlanTargetView>('day');

    const { weekStartDay, targetsOn, refeedDays, calorieToleranceOn, dishes, ingredients, person } = usePlannerProfile();
    const plannerWeek = usePlannerWeek(weekStartDay);
    const { week, selectedDate } = plannerWeek;
    const day = useDayPlan(selectedDate);
    const { usualMeals, reload: reloadUsualMeals } = useUsualMeals();
    const weekTotals = useWeekAverage(week.map(weekDay => weekDay.date), day.plan);
    const prepRoles = useMealPreps(selectedDate, dishes, day.plan);
    // The dishes' own pictures (#288), for the planned meals' rows.
    const dishImages = useMemo(() => {
        const images = new Map<number, string>();
        for (const dish of dishes) {
            if (dish.image) images.set(dish.id, dish.image);
        }
        return images;
    }, [dishes]);

    const slotLabel = (slot: MealSlot): string => {
        if (isMainMealSlot(slot) || slot === SUPPLEMENTS_SLOT) return t(slot);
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
        }, undefined, { icon: 'trash' });
    };

    const slots = day.slotOrder.map(toPlannerSlot);
    // A snack or the supplements are held by their heading and dragged among the main meals (#345); those stay in their order.
    const drag = useDragReorder(slots.length, (fromIndex, toIndex) => day.moveSlot(fromIndex, toIndex));
    const dragging = drag.draggedIndex !== null;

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
            }, t('untickWeekConfirm'), { danger: false, icon: 'check' });
        } else {
            confirmAlert(t('tickWeekTitle'), t('tickWeekMessage', { count: entryIds.length, open }), () => {
                void day.setMealsEaten(entryIds, true);
            }, t('tickWeekConfirm'), { danger: false, icon: 'check' });
        }
    };
    const isWeekView = targetView === 'week';

    return (
        <SafeAreaView testID="screen-diet" edges={TAB_SCREEN_EDGES} style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            {/*
              One scroll view for the whole planner. Its first child, the week and the
              targets, is a sticky header: it stays pinned at the top while the meals
              scroll below it, and a swipe that starts on it scrolls the meals too.
            */}
            <ScrollView
                testID="planner-scroll"
                style={styles.scroll}
                stickyHeaderIndices={[0]}
                showsVerticalScrollIndicator={false}
                scrollEnabled={!dragging}
            >
                <View style={styles.pinnedTop}>
                    <ScreenHeader title={t('mealPlanner')}>
                        <IconButton onPress={() => setOpenDialog('presets')} accessibilityLabel={t('presets')} testID="planner-presets">
                            <LayersIcon color={colors.textSecondary} />
                        </IconButton>
                    </ScreenHeader>

                    {/* The month row stays; only the day row below it slides from week to week. */}
                    <WeekNavigator
                        title={weekTitle}
                        isAwayFromToday={plannerWeek.weekOffset !== 0}
                        onPrevious={plannerWeek.previousWeek}
                        onNext={plannerWeek.nextWeek}
                        onToday={plannerWeek.goToToday}
                        onOpenCalendar={() => setOpenDialog('calendar')}
                    />

                    <SwipePages
                        testID="week-swipe-area"
                        onPrevious={plannerWeek.previousWeek}
                        onNext={plannerWeek.nextWeek}
                        pageKey={firstDay?.date ?? ''}
                        renderPage={step => (
                            <DayTabs
                                week={step === 0 ? week : plannerWeek.weekAt(step)}
                                selectedIndex={plannerWeek.dayIndex}
                                onSelect={plannerWeek.selectDay}
                                refeedDays={refeedDays}
                            />
                        )}
                    />
                </View>

                <View style={styles.mealsContent}>
                    <PlanTargetCard
                        view={targetView}
                        onChangeView={setTargetView}
                        totals={isWeekView ? weekTotals.average : sumDay(day.plan)}
                        targets={isWeekView ? averageTargets(week.map(weekDay => targetsOn(weekDay.date))) : targetsOn(selectedDate)}
                        isRefeed={!isWeekView && refeedDays.includes(selectedDate)}
                        calorieTolerance={calorieToleranceOn(selectedDate)}
                        eaten={isWeekView ? weekState : dayState}
                        onToggleEaten={isWeekView ? handleWeekCheck : () => { void day.setDayEaten(dayState !== 'all'); }}
                        onOpenMicronutrients={() => setOpenDialog('micronutrients')}
                    />
                    <View {...drag.panHandlers}>
                        {slots.map((slot, index) => (
                            <MealSlotSection
                                key={slot.key}
                                slot={slot.key}
                                label={slotLabel(slot.key)}
                                meals={day.plan[slot.key] ?? []}
                                onAddDish={() => {
                                    setPickingFor(slot.key);
                                    // The dishes usually planned for this meal come first in the picker.
                                    void reloadUsualMeals();
                                }}
                                onDelete={slot.snackNumber !== null ? () => handleDeleteSnack(slot.key) : undefined}
                                onToggleEaten={meal => { void day.toggleEaten(meal); }}
                                onEditServings={meal => {
                                    setPortionsFor(meal);
                                    setPortionsSlot(slot.key);
                                }}
                                prepRoles={prepRoles}
                                dishImages={dishImages}
                                ingredients={ingredients}
                                onSetFreshlyCooked={(meal, freshlyCooked) => { void day.setFreshlyCooked(meal, freshlyCooked); }}
                                pickedUp={drag.draggedIndex === index}
                                onLongPress={!isMainMealSlot(slot.key) ? () => drag.start(index) : undefined}
                                onPressIn={drag.pressIn}
                                onPressOut={drag.release}
                                onLayout={drag.rowLayout(index)}
                                motion={drag.rowMotion(index)}
                            />
                        ))}
                    </View>
                    <Pressable
                        style={styles.addSnack}
                        onPress={withTapFeedback(() => setOpenDialog('addSnack'))}
                        accessibilityRole="button"
                        accessibilityLabel={t('addSnack')}
                        testID="planner-add-snack"
                    >
                        <AppleIcon color={colors.primaryText} />
                        <Text style={styles.addSnackText}>{t('addSnack')}</Text>
                        <HapticTap />
                    </Pressable>
                    <View style={styles.floatingButtonClearance} />
                </View>
            </ScrollView>

            <PortionSliderModal
                meal={portionsFor}
                subtitle={portionsSlot ? slotLabel(portionsSlot) : undefined}
                dish={dishes.find(dish => dish.id === portionsFor?.dishId)}
                ingredients={ingredients}
                onClose={() => setPortionsFor(null)}
                onSave={(portions, tuning) => {
                    if (portionsFor) void day.saveMeal(portionsFor, portions, tuning);
                    setPortionsFor(null);
                }}
                onRemove={() => {
                    if (portionsFor && portionsSlot) void day.removeMeal(portionsSlot, portionsFor.entryId);
                    setPortionsFor(null);
                }}
            />

            <DishPickerModal
                visible={pickingFor !== null}
                slot={pickingFor}
                slotLabel={pickingFor ? slotLabel(pickingFor) : ''}
                dishes={dishes}
                usualMeals={usualMeals}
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
            <AddSnackSheet
                visible={openDialog === 'addSnack'}
                date={selectedDate}
                weekDates={week.map(weekDay => weekDay.date)}
                onAdd={(dates, after) => {
                    setOpenDialog(null);
                    void day.addSnack(dates, after);
                }}
                onClose={() => setOpenDialog(null)}
            />
            <MicronutrientSheet
                visible={openDialog === 'micronutrients'}
                week={weekTotals.days}
                day={day.plan}
                dishes={dishes}
                ingredients={ingredients}
                weekTargets={week.map(weekDay => targetsOn(weekDay.date))}
                dayTargets={targetsOn(selectedDate)}
                person={person}
                onClose={() => setOpenDialog(null)}
            />
            <PresetMenuModal
                visible={openDialog === 'presets'}
                week={week}
                onClose={() => setOpenDialog(null)}
                onPresetLoaded={() => { void day.reload(); }}
            />
            {/* Content scrolled up fades out under the status bar; drawn by the screen, so it moves with a swipe. */}
            <TopFade />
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
    scroll: {
        flex: 1,
    },
    // Opaque, so the meals scrolling up disappear behind the pinned top.
    pinnedTop: {
        backgroundColor: colors.background,
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 16 + ASSISTANT_ROOM,
        gap: 12,
    },
    mealsContent: {
        paddingHorizontal: PAGE_PADDING,
        gap: SECTION_GAP,
    },
    addSnack: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'center',
        gap: 8,
        minHeight: MIN_TOUCH_TARGET,
        paddingHorizontal: 16,
    },
    addSnackText: {
        ...TEXT.link,
        color: colors.primaryText,
    },
    floatingButtonClearance: {
        height: FLOATING_BUTTON_CLEARANCE,
    },
});

export default DietScreen;
