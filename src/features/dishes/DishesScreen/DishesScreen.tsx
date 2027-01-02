/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState, useCallback, useEffect } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, StatusBar, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import { usePictureRun } from '@shared/usePictureRun';
import { useTranslations } from '@i18n/useTranslations';
import { answerNewDishPicture, loadAllDishes, deleteDish, saveDish, updateDish, getDishById } from '@core/storage';
import { mainMealOf, useUsualMeals } from '@shared/useUsualMeals';
import type { Dish, DishInput } from '@core/storage/types';
import { messageAlert } from '@core/utils/confirmAlert';
import ConfirmModal from '@shared/ConfirmModal';
import { PlusIcon, TrashIcon } from '@shared/icons';
import AddDishModal from '@features/dishes/AddDishModal';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import { usePauseTabSwipe } from '@navigation/usePauseTabSwipe';
import SelectionBar from '@shared/SelectionBar';
import ScreenHeader from '@shared/ScreenHeader';
import IconButton from '@shared/IconButton';
import EmptyState from '@shared/EmptyState';
import FilterChips from '@shared/FilterChips';
import type { FilterChip } from '@shared/FilterChips';
import NewPicturesCard from '@features/dishes/NewPicturesCard';
import DishGroupSection from '@features/dishes/DishGroupSection';
import { groupDishesByMeal } from '../dishGroups';
import type { DishGroupKey } from '../dishGroups';
import { useSelection } from '@shared/useSelection';
import { tapFeedback } from '@core/haptics';
import strings from './DishesScreen.i18n';
import { FLOATING_BUTTON_CLEARANCE, TOP_FADE_HEIGHT } from '@core/constants';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';
import SearchField, { SearchIcon } from '@shared/SearchField';
import { matchesSearch } from '@core/utils/search';
import TopFade from '@shared/TopFade';

/** What the chips show: every dish, or one meal's. */
type DishFilter = 'all' | DishGroupKey;

// The macros the legend names, in the order of the tiles' bars, and its dots' size.
const LEGEND = ['protein', 'carbs', 'fat'] as const;
const LEGEND_DOT = 10;

/**
 * The cookbook (#243): the dishes as tiles, grouped by the meal each is
 * usually planned for, with chips to show one meal only. Tap a dish to edit
 * it, + to create one. A long press starts choosing several
 * dishes, which are then deleted together.
 * @returns Rendered dishes screen
 */
const DishesScreen = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const tabSwipe = usePauseTabSwipe();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [dishes, setDishes] = useState<Dish[]>([]);
    const { usualMeals, reload: reloadUsualMeals } = useUsualMeals();
    const [search, setSearch] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const [filter, setFilter] = useState<DishFilter>('all');
    const [modalVisible, setModalVisible] = useState(false);
    // The dish open in the modal, with its ingredient lines; null while creating.
    const [editingDish, setEditingDish] = useState<Dish | null>(null);
    const selection = useSelection();
    const { clear: clearSelection } = selection;

    // Choosing or letting go of an item, felt as a tick like the meal checkboxes.
    const choose = (id: number): void => {
        tapFeedback();
        selection.toggle(id);
    };

    const reloadDishes = useCallback(async (): Promise<void> => {
        const [loaded] = await Promise.all([loadAllDishes(), reloadUsualMeals()]);
        setDishes(loaded);
    }, [reloadUsualMeals]);

    useLoadWhenShown(
        useCallback(() => {
            reloadDishes();
            // Leaving the tab ends a selection, so it never waits unseen.
            return clearSelection;
        }, [reloadDishes, clearSelection]),
    );

    // Pictures the user's own AI draws come in one by one (#615), also while this screen is open.
    const { drawn } = usePictureRun();
    useEffect(() => {
        if (drawn === 0) return;
        void loadAllDishes().then(setDishes);
    }, [drawn]);

    const closeModal = (): void => {
        setModalVisible(false);
        setEditingDish(null);
    };

    const handleSave = async (dish: DishInput): Promise<void> => {
        if (editingDish) {
            const updated = await updateDish(editingDish.id, dish);
            if (!updated) {
                messageAlert(t('common:error'), t('errorUpdate'), 'warning');
                return;
            }
        } else {
            const result = await saveDish(dish);
            if (!result.success) {
                messageAlert(t('common:error'), t('errorSave'), 'warning');
                return;
            }
            closeModal();
        }
        // A dish being edited saves itself while its form stays open.
        await reloadDishes();
    };

    // Takes or discards new pictures Claude drew, one after the other: each rewrites the stored dishes.
    const answerPictures = async (ids: number[], take: boolean): Promise<void> => {
        for (const id of ids) await answerNewDishPicture(id, take);
        await reloadDishes();
    };

    // The dishes waiting for the answer to "delete?", or null while not asking.
    const [pendingDelete, setPendingDelete] = useState<number[] | null>(null);

    // Asks once for all the chosen dishes, in the app's own dialog.
    const handleDeleteSelected = (): void => {
        setPendingDelete([...selection.selectedIds]);
    };

    // The delete button in the form: the form closes, and the same question is asked for its dish.
    const askToDeleteEdited = (id: number): void => {
        closeModal();
        setPendingDelete([id]);
    };

    // Deletes the dishes the user agreed to delete.
    const deletePending = async (): Promise<void> => {
        const ids = pendingDelete ?? [];
        setPendingDelete(null);
        let failures = 0;
        for (const id of ids) {
            const deleted = await deleteDish(id);
            if (!deleted) failures += 1;
        }
        clearSelection();
        reloadDishes();
        if (failures > 0) {
            messageAlert(t('common:error'), t('errorDelete'), 'warning');
        }
    };

    const openAddModal = (): void => {
        setEditingDish(null);
        setModalVisible(true);
    };

    // The list holds dishes without their ingredient lines; load the full dish to edit it.
    const openEditModal = async (dish: Dish): Promise<void> => {
        setEditingDish(await getDishById(dish.id));
        setModalVisible(true);
    };

    // A tap opens the dish, or, while choosing, chooses it or lets it go.
    const handlePressDish = (dish: Dish): void => {
        if (selection.selecting) {
            choose(dish.id);
        } else {
            openEditModal(dish);
        }
    };

    // What the page shows: the dishes matching the search, by their usual meal,
    // only the chosen meal's while a chip other than All is on.
    const matching = dishes.filter(item => matchesSearch(item.name, search));
    const allGroups = groupDishesByMeal(matching, usualMeals);
    const groups = filter === 'all' ? allGroups : allGroups.filter(group => group.key === filter);
    const shownIds = groups.flatMap(group => group.dishes.map(item => item.id));
    const chips: FilterChip<DishFilter>[] = [{ key: 'all', label: t('all') }];
    for (const group of groupDishesByMeal(dishes, usualMeals)) {
        chips.push({ key: group.key, label: t(`${group.key}Chip`) });
    }

    return (
        <SafeAreaView testID="screen-dishes" edges={TAB_SCREEN_EDGES} style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <View style={styles.header}>
                <ScreenHeader title={t('title')} subtitle={t('subtitle', { count: dishes.length })}>
                    {dishes.length > 0 ? (
                        <IconButton testID="dishes-search-open" onPress={() => setSearchOpen(open => !open)} accessibilityLabel={t('search')}>
                            <SearchIcon color={colors.text} />
                        </IconButton>
                    ) : null}
                    {selection.selecting ? null : (
                        <IconButton accent testID="dishes-add" onPress={openAddModal} accessibilityLabel={t('add')}>
                            <PlusIcon color={colors.onPrimary} size={24} strokeWidth={2.6} />
                        </IconButton>
                    )}
                </ScreenHeader>
            </View>

            {/* While choosing, the bar sits under the title, as in the design. */}
            {selection.selecting ? (
                <SelectionBar
                    count={selection.count}
                    onCancel={clearSelection}
                    allState={selection.stateOf(shownIds)}
                    onToggleAll={() => {
                        tapFeedback();
                        selection.toggleAll(shownIds);
                    }}
                    onDelete={handleDeleteSelected}
                    testIDPrefix="dishes-selection"
                />
            ) : null}

            {searchOpen || search ? <SearchField value={search} onChangeText={setSearch} testID="dishes-search" autoFocus /> : null}

            {/* The chips and the legend stay put above the list, so the colours of the
                tiles' bars are always explained, however far the list is scrolled. */}
            {dishes.length > 0 ? (
                <View style={styles.fixedTop} testID="dishes-fixed-top">
                    {/* A sideways swipe on the chips scrolls them, not to the next tab (#342). */}
                    <View
                        testID="dishes-filter-swipe"
                        onTouchStart={tabSwipe.pause}
                        onTouchEnd={tabSwipe.resume}
                        onTouchCancel={tabSwipe.resume}
                    >
                        <FilterChips chips={chips} selected={filter} onSelect={setFilter} testIDPrefix="dishes-filter" />
                    </View>
                    <View style={styles.legend} testID="dishes-legend">
                        {LEGEND.map(macro => (
                            <View key={macro} style={styles.legendItem}>
                                <View style={[styles.legendDot, { backgroundColor: colors[macro] }]} />
                                <Text style={styles.legendText}>{t(`common:${macro}`)}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            ) : null}

            <ScrollView testID="dishes-list" style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
                {selection.selecting ? null : (
                    <NewPicturesCard
                        dishes={dishes.filter(item => item.pendingImage)}
                        kindOf={item => mainMealOf(item, usualMeals) ?? 'dinner'}
                        onAnswer={(ids, take) => { void answerPictures(ids, take); }}
                    />
                )}
                {groups.map(group => (
                    <DishGroupSection
                        key={group.key}
                        group={group}
                        title={t(group.key)}
                        selecting={selection.selecting}
                        isSelected={selection.isSelected}
                        onPressDish={handlePressDish}
                        onLongPressDish={dish => choose(dish.id)}
                    />
                ))}
                {dishes.length === 0 ? (
                    <EmptyState title={t('emptyTitle')} message={t('empty')} actionLabel={t('add')} onAction={openAddModal} actionTestID="dishes-empty-add" />
                ) : null}
                {dishes.length > 0 && groups.length === 0 ? (
                    <Text style={styles.emptyText}>{t('noMatches', { search })}</Text>
                ) : null}
            </ScrollView>


            <ConfirmModal
                visible={pendingDelete !== null}
                danger
                icon={<TrashIcon color={colors.errorText} size={24} />}
                title={t('deleteTitle', { count: pendingDelete?.length ?? 0 })}
                message={t('deleteSelectedConfirm', { count: pendingDelete?.length ?? 0 })}
                confirmText={t('common:delete')}
                onConfirm={deletePending}
                onCancel={() => setPendingDelete(null)}
            />

            <AddDishModal
                visible={modalVisible}
                onClose={closeModal}
                onSave={handleSave}
                initialData={editingDish}
                isEditing={editingDish !== null}
                kind={editingDish ? mainMealOf(editingDish, usualMeals) ?? 'dinner' : 'dinner'}
                onDelete={editingDish ? () => askToDeleteEdited(editingDish.id) : undefined}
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
    },
    header: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 16,
    },
    fixedTop: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 14,
        gap: 14,
    },
    list: {
        flex: 1,
    },
    listContent: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 8,
        paddingBottom: FLOATING_BUTTON_CLEARANCE,
        gap: SECTION_GAP,
    },
    legend: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    legendDot: {
        width: LEGEND_DOT,
        height: LEGEND_DOT,
        borderRadius: LEGEND_DOT / 4,
    },
    legendText: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 13,
        color: colors.textSecondary,
    },
    emptyText: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        textAlign: 'center',
        paddingTop: 40,
    },
});

export default DishesScreen;
