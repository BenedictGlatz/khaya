/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState, useCallback } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, StatusBar, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { loadAllDishes, deleteDish, saveDish, updateDish, getDishById } from '@core/storage';
import type { Dish, DishInput } from '@core/storage/types';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import AddDishModal from '@features/dishes/AddDishModal';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import SelectionBar from '@shared/SelectionBar';
import SelectableRow from '@shared/SelectableRow';
import ScreenHeader from '@shared/ScreenHeader';
import FloatingAddButton from '@shared/FloatingAddButton';
import { useSelection } from '@shared/useSelection';
import { tapFeedback } from '@core/haptics';
import strings from './DishesScreen.i18n';
import { FLOATING_BUTTON_CLEARANCE, TOP_FADE_HEIGHT } from '@core/constants';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { LIST_ITEM_GAP, PAGE_PADDING } from '@theme/surfaces';
import SearchField from '@shared/SearchField';
import { matchesSearch } from '@core/utils/search';

/**
 * The list of dishes with their calories, macros, price and servings. Tap a
 * dish to edit it, + to create one. A long press starts choosing several
 * dishes, which are then deleted together.
 * @returns Rendered dishes screen
 */
const DishesScreen = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [dishes, setDishes] = useState<Dish[]>([]);
    const [search, setSearch] = useState('');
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
        setDishes(await loadAllDishes());
    }, []);

    useLoadWhenShown(
        useCallback(() => {
            reloadDishes();
            // Leaving the tab ends a selection, so it never waits unseen.
            return clearSelection;
        }, [reloadDishes, clearSelection]),
    );

    const closeModal = (): void => {
        setModalVisible(false);
        setEditingDish(null);
    };

    const handleSave = async (dish: DishInput): Promise<void> => {
        if (editingDish) {
            const updated = await updateDish(editingDish.id, dish);
            if (!updated) {
                messageAlert(t('common:error'), t('errorUpdate'));
                return;
            }
        } else {
            const result = await saveDish(dish);
            if (!result.success) {
                messageAlert(t('common:error'), t('errorSave'));
                return;
            }
        }
        closeModal();
        reloadDishes();
    };

    // Deletes the chosen dishes after asking once for all of them.
    // confirmAlert, not Alert.alert with buttons: those buttons do nothing on web.
    const handleDeleteSelected = (): void => {
        const ids = [...selection.selectedIds];
        const count = ids.length;
        confirmAlert(t('deleteTitle', { count }), t('deleteSelectedConfirm', { count }), async () => {
            let failures = 0;
            for (const id of ids) {
                const deleted = await deleteDish(id);
                if (!deleted) failures += 1;
            }
            clearSelection();
            reloadDishes();
            if (failures > 0) {
                messageAlert(t('common:error'), t('errorDelete'));
            }
        });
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

    const renderDish = ({ item }: { item: Dish }): ReactElement => {
        const checked = selection.isSelected(item.id);
        // While choosing, a tap chooses or lets go; otherwise it opens the dish.
        const handlePress = (): void => {
            if (selection.selecting) {
                choose(item.id);
            } else {
                openEditModal(item);
            }
        };
        const handleLongPress = (): void => choose(item.id);
        return (
            <SelectableRow
                testID={`dish-row-${item.id}`}
                checkTestID={`dish-check-${item.id}`}
                selecting={selection.selecting}
                checked={checked}
                onPress={handlePress}
                onLongPress={handleLongPress}
                label={item.name}
            >
                <View style={styles.dishTop}>
                    <Text style={styles.dishName} numberOfLines={2}>{item.name}</Text>
                    <Text style={styles.calories}>
                        {Math.round(item.totalCalories)} {t('common:kcal')}
                    </Text>
                </View>
                <Text style={styles.detailText}>
                    {t('macro', {
                        protein: Math.round(item.totalProtein),
                        carbs: Math.round(item.totalCarbs),
                        fat: Math.round(item.totalFat),
                    })}
                </Text>
                <Text style={styles.detailText}>
                    €{item.totalPrice.toFixed(2)} • {t('serving', { count: item.servings })}
                </Text>
            </SelectableRow>
        );
    };

    // What the list shows: everything, or the names matching the search.
    const shown = dishes.filter(item => matchesSearch(item.name, search));
    const shownIds = shown.map(item => item.id);

    return (
        <SafeAreaView testID="screen-dishes" edges={TAB_SCREEN_EDGES} style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <View style={styles.header}>
                <ScreenHeader title={t('title')} />
            </View>

            {dishes.length > 0 ? <SearchField value={search} onChangeText={setSearch} testID="dishes-search" /> : null}

            <FlatList
                data={shown}
                renderItem={renderDish}
                keyExtractor={item => String(item.id)}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>
                            {search ? t('noMatches', { search }) : t('empty')}
                        </Text>
                    </View>
                }
            />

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
            ) : (
                <FloatingAddButton testID="dishes-add" onPress={openAddModal} accessibilityLabel={t('add')} />
            )}

            <AddDishModal
                visible={modalVisible}
                onClose={closeModal}
                onSave={handleSave}
                initialData={editingDish}
                isEditing={editingDish !== null}
            />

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
    listContent: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 4,
        paddingBottom: FLOATING_BUTTON_CLEARANCE,
        gap: LIST_ITEM_GAP,
    },
    dishTop: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 10,
        marginBottom: 4,
    },
    dishName: {
        ...TEXT.listItem,
        color: colors.text,
        flexShrink: 1,
    },
    calories: {
        ...TEXT.link,
        color: colors.primaryText,
    },
    detailText: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 60,
    },
    emptyText: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        textAlign: 'center',
    },
});

export default DishesScreen;
