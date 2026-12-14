import React, { useState, useCallback } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, StatusBar, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { loadAllDishes, deleteDish, saveDish, updateDish, getDishById } from '@core/storage';
import type { Dish, DishInput } from '@core/storage/types';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import AddDishModal from '@features/dishes/AddDishModal';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import { PlusIcon } from '@shared/icons';
import SelectionBar from '@shared/SelectionBar';
import SelectionCheckbox from '@shared/SelectionCheckbox';
import { useSelection } from '@shared/useSelection';
import HapticPressOverlay from '@shared/HapticPressOverlay';
import { tapFeedback } from '@core/haptics';
import strings from './DishesScreen.i18n';
import { DEFAULT_ACTIVE_OPACITY, FLOATING_BUTTON_BOTTOM, FLOATING_BUTTON_CLEARANCE, TOP_FADE_HEIGHT } from '@core/constants';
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
        // A tap opens the dish. While choosing only the checkbox reacts, so the row scrolls.
        const handlePress = (): void => {
            openEditModal(item);
        };
        const handleLongPress = (): void => choose(item.id);
        return (
            <TouchableOpacity
                testID={`dish-row-${item.id}`}
                style={[styles.dishItem, { backgroundColor: colors.surface }]}
                // While choosing the row has no action and no press highlight (not `disabled`,
                // which would mark the checkbox inside it as disabled too).
                onPress={selection.selecting ? undefined : handlePress}
                onLongPress={selection.selecting ? undefined : handleLongPress}
                activeOpacity={selection.selecting ? 1 : DEFAULT_ACTIVE_OPACITY}
            >
                {selection.selecting ? (
                    <SelectionCheckbox
                        checked={checked}
                        onPress={() => choose(item.id)}
                        label={item.name}
                        testID={`dish-check-${item.id}`}
                    />
                ) : null}
                <View style={styles.dishInfo}>
                    <Text style={[styles.dishName, { color: colors.text }]}>{item.name}</Text>
                    <View style={styles.dishDetails}>
                        <Text style={[styles.detailText, { color: colors.primary }]}>
                            {Math.round(item.totalCalories)} {t('common:kcal')}
                        </Text>
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}> • </Text>
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                            {t('macro', {
                                protein: Math.round(item.totalProtein),
                                carbs: Math.round(item.totalCarbs),
                                fat: Math.round(item.totalFat),
                            })}
                        </Text>
                    </View>
                    <Text style={[styles.priceText, { color: colors.textSecondary }]}>
                    €{item.totalPrice.toFixed(2)} • {t('serving', { count: item.servings })}
                    </Text>
                </View>
                {/* Outside choosing only: while choosing, the rest of the row is left for scrolling. */}
                {selection.selecting ? null : (
                    <HapticPressOverlay
                        checked={false}
                        tapTicks={false}
                        onPress={handlePress}
                        onLongPress={handleLongPress}
                        label={item.name}
                    />
                )}
            </TouchableOpacity>
        );
    };

    // What the list shows: everything, or the names matching the search.
    const shown = dishes.filter(item => matchesSearch(item.name, search));
    const shownIds = shown.map(item => item.id);

    return (
        <SafeAreaView testID="screen-dishes" edges={TAB_SCREEN_EDGES} style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <View style={styles.header}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>{t('title')}</Text>
            </View>

            {dishes.length > 0 ? <SearchField value={search} onChangeText={setSearch} testID="dishes-search" /> : null}

            <FlatList
                data={shown}
                renderItem={renderDish}
                keyExtractor={item => String(item.id)}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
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
                <TouchableOpacity
                    testID="dishes-add"
                    style={[styles.fab, { backgroundColor: colors.primary }]}
                    onPress={openAddModal}
                    activeOpacity={0.8}
                >
                    <PlusIcon color={colors.onPrimary} size={28} strokeWidth={2.5} />
                </TouchableOpacity>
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

const styles = StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: {
        flex: 1,
        paddingTop: TOP_FADE_HEIGHT,
    },
    header: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '600',
    },
    listContent: {
        padding: 16,
        paddingBottom: FLOATING_BUTTON_CLEARANCE,
    },
    dishItem: {
        // A long press chooses the item; in a browser it must not select the text as well.
        userSelect: 'none',
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
    },
    dishInfo: {
        flex: 1,
    },
    dishName: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 6,
    },
    dishDetails: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        marginBottom: 4,
    },
    detailText: {
        fontSize: 13,
    },
    priceText: {
        fontSize: 12,
        marginTop: 4,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 60,
    },
    emptyText: {
        fontSize: 16,
        fontStyle: 'italic',
        textAlign: 'center',
    },
    fab: {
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
    },
});

export default DishesScreen;
