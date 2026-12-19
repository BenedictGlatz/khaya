import React, { useState, useCallback } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, StatusBar, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { loadAllDishes, loadAllIngredients, deleteIngredient, saveIngredient, updateIngredient, loadSectionNames } from '@core/storage';
import type { Ingredient, IngredientInput, SectionNames } from '@core/storage/types';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import AddIngredientModal from '@features/ingredients/AddIngredientModal';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import { PlusIcon } from '@shared/icons';
import SelectionBar from '@shared/SelectionBar';
import SelectionCheckbox from '@shared/SelectionCheckbox';
import { useSelection } from '@shared/useSelection';
import HapticPressOverlay, { pressBelowOverlay } from '@shared/HapticPressOverlay';
import { tapFeedback } from '@core/haptics';
import strings from './IngredientsScreen.i18n';
import { dishesUsing, namedDishes } from '@features/ingredients/ingredientUse';
import { FLOATING_BUTTON_BOTTOM, FLOATING_BUTTON_CLEARANCE, TOP_FADE_HEIGHT } from '@core/constants';
import SearchField from '@shared/SearchField';
import { matchesSearch } from '@core/utils/search';

// Alphabetical, ignoring case and accents ("apple" next to "Äpfel").
const byName = (a: Ingredient, b: Ingredient): number => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

/**
 * The ingredient list, alphabetical, with stock, package size, price per kilo
 * and store section. Tap to edit, + to add. A long press starts choosing
 * several ingredients, which are then deleted together.
 * @returns Rendered ingredients screen
 */
const IngredientsScreen = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const [ingredients, setIngredients] = useState<Ingredient[]>([]);
    const [search, setSearch] = useState('');
    const [modalVisible, setModalVisible] = useState(false);
    const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
    const [sectionNames, setSectionNames] = useState<SectionNames>({});
    const selection = useSelection();
    const { clear: clearSelection } = selection;

    // Choosing or letting go of an item, felt as a tick like the meal checkboxes.
    const choose = (id: number): void => {
        tapFeedback();
        selection.toggle(id);
    };

    // Ingredients and section names; the form may have renamed sections.
    const reload = useCallback(async (): Promise<void> => {
        const [loadedIngredients, loadedNames] = await Promise.all([loadAllIngredients(), loadSectionNames()]);
        setIngredients([...loadedIngredients].sort(byName));
        setSectionNames(loadedNames);
    }, []);

    useLoadWhenShown(
        useCallback(() => {
            reload();
            // Leaving the tab ends a selection, so it never waits unseen.
            return clearSelection;
        }, [reload, clearSelection]),
    );

    const closeModal = (): void => {
        setModalVisible(false);
        setEditingIngredient(null);
        reload();
    };

    const handleSave = async (ingredient: IngredientInput): Promise<void> => {
        if (editingIngredient) {
            const updated = await updateIngredient(editingIngredient.id, ingredient);
            if (!updated) {
                messageAlert(t('common:error'), t('errorUpdate'));
                return;
            }
        } else {
            const result = await saveIngredient(ingredient);
            if (!result.success) {
                messageAlert(t('common:error'), t('errorSave'));
                return;
            }
        }
        closeModal();
    };

    // The confirmation text: the question, plus a warning naming the dishes that
    // still use the chosen ingredients, since those would lose them.
    const deleteMessage = async (ids: number[]): Promise<string> => {
        const question = t('deleteSelectedConfirm', { count: ids.length });
        const using = dishesUsing(ids, await loadAllDishes().catch(() => []));
        if (using.length === 0) return question;
        const { names, more } = namedDishes(using);
        const listed = more > 0 ? t('andMore', { names, count: more }) : names;
        return `${question}\n\n${t('usedInDishes', { names: listed })}`;
    };

    // Deletes the chosen ingredients after asking once for all of them.
    // confirmAlert, not Alert.alert with buttons: those buttons do nothing on web.
    const handleDeleteSelected = async (): Promise<void> => {
        const ids = [...selection.selectedIds];
        const count = ids.length;
        const message = await deleteMessage(ids);
        confirmAlert(t('deleteTitle', { count }), message, async () => {
            let failures = 0;
            for (const id of ids) {
                const deleted = await deleteIngredient(id);
                if (!deleted) failures += 1;
            }
            clearSelection();
            reload();
            if (failures > 0) {
                messageAlert(t('common:error'), t('errorDelete'));
            }
        });
    };

    const openModal = (ingredient: Ingredient | null): void => {
        setEditingIngredient(ingredient);
        setModalVisible(true);
    };

    const renderIngredient = ({ item }: { item: Ingredient }): ReactElement => {
        const section = item.storeSection;
        const checked = selection.isSelected(item.id);
        // While choosing, a tap chooses or lets go; otherwise it opens the ingredient.
        const handlePress = (): void => (selection.selecting ? choose(item.id) : openModal(item));
        const handleLongPress = (): void => choose(item.id);
        return (
            <TouchableOpacity
                testID={`ingredient-row-${item.id}`}
                style={[styles.ingredientItem, { backgroundColor: colors.surface }]}
                // On the web the overlay below handles both and lets swipes through to the pager.
                onPress={pressBelowOverlay(handlePress)}
                onLongPress={pressBelowOverlay(handleLongPress)}
            >
                {selection.selecting ? <SelectionCheckbox checked={checked} testID={`ingredient-check-${item.id}`} /> : null}
                <View style={styles.ingredientInfo}>
                    <View style={styles.ingredientHeader}>
                        <Text style={[styles.ingredientName, { color: colors.text }]}>{item.name}</Text>
                        {section ? (
                            <View style={[styles.sectionBadge, { backgroundColor: colors.background }]}>
                                <Text style={[styles.sectionBadgeNum, { color: colors.primaryText }]}>{section}</Text>
                                <Text style={[styles.sectionBadgeText, { color: colors.textSecondary }]} numberOfLines={1}>
                                    {sectionNames[section] || t('section', { num: section })}
                                </Text>
                            </View>
                        ) : null}
                    </View>
                    <View style={styles.ingredientDetails}>
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                            {t('stock', { grams: item.gramsInStock })}
                        </Text>
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}> | </Text>
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                            {t('perPkg', { grams: item.gramsPerPackage })}
                        </Text>
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}> | </Text>
                        <Text style={[styles.detailText, { color: colors.primaryText }]}>
                            {t('pricePerKg', { price: item.pricePerKg.toFixed(2) })}
                        </Text>
                    </View>
                </View>
                <HapticPressOverlay
                    checked={checked}
                    tapTicks={selection.selecting}
                    onPress={handlePress}
                    onLongPress={handleLongPress}
                    label={item.name}
                />
            </TouchableOpacity>
        );
    };

    // What the list shows: everything, or the names matching the search.
    const shown = ingredients.filter(item => matchesSearch(item.name, search));
    const shownIds = shown.map(item => item.id);

    return (
        <SafeAreaView testID="screen-ingredients" edges={TAB_SCREEN_EDGES} style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <View style={styles.header}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>{t('title')}</Text>
            </View>

            {ingredients.length > 0 ? <SearchField value={search} onChangeText={setSearch} testID="ingredients-search" /> : null}

            <FlatList
                data={shown}
                renderItem={renderIngredient}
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
                    testIDPrefix="ingredients-selection"
                />
            ) : (
                <TouchableOpacity
                    testID="ingredients-add"
                    style={[styles.fab, { backgroundColor: colors.primary }]}
                    onPress={() => openModal(null)}
                    activeOpacity={0.8}
                >
                    <PlusIcon color={colors.onPrimary} size={28} strokeWidth={2.5} />
                </TouchableOpacity>
            )}

            <AddIngredientModal
                visible={modalVisible}
                onClose={closeModal}
                onSave={handleSave}
                initialData={editingIngredient}
                isEditing={editingIngredient !== null}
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
    ingredientItem: {
        // A long press chooses the item; in a browser it must not select the text as well.
        userSelect: 'none',
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
    },
    ingredientInfo: {
        flex: 1,
    },
    ingredientHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    ingredientName: {
        fontSize: 16,
        fontWeight: '600',
        flexShrink: 1,
    },
    sectionBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        gap: 4,
        marginLeft: 8,
    },
    sectionBadgeNum: {
        fontSize: 12,
        fontWeight: '700',
    },
    sectionBadgeText: {
        fontSize: 12,
        maxWidth: 100,
    },
    ingredientDetails: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    detailText: {
        fontSize: 14,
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

export default IngredientsScreen;
