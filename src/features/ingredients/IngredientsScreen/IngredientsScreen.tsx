/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState, useCallback } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, StatusBar, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { loadAllDishes, loadAllIngredients, deleteIngredient, saveIngredient, updateIngredient, loadSectionNames } from '@core/storage';
import type { Ingredient, IngredientInput, SectionNames } from '@core/storage/types';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import AddIngredientModal from '@features/ingredients/AddIngredientModal';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import SelectionBar from '@shared/SelectionBar';
import SelectableRow from '@shared/SelectableRow';
import ScreenHeader from '@shared/ScreenHeader';
import FloatingAddButton from '@shared/FloatingAddButton';
import Tag from '@shared/Tag';
import { useSelection } from '@shared/useSelection';
import { tapFeedback } from '@core/haptics';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { LIST_ITEM_GAP, PAGE_PADDING } from '@theme/surfaces';
import strings from './IngredientsScreen.i18n';
import { dishesUsing, namedDishes } from '@features/ingredients/ingredientUse';
import { FLOATING_BUTTON_CLEARANCE, TOP_FADE_HEIGHT } from '@core/constants';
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
    const styles = createStyles(colors);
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
            <SelectableRow
                testID={`ingredient-row-${item.id}`}
                checkTestID={`ingredient-check-${item.id}`}
                selecting={selection.selecting}
                checked={checked}
                onPress={handlePress}
                onLongPress={handleLongPress}
                label={item.name}
            >
                <View style={styles.ingredientHeader}>
                    <Text style={styles.ingredientName} numberOfLines={2}>{item.name}</Text>
                    <Text style={styles.price}>{t('pricePerKg', { price: item.pricePerKg.toFixed(2) })}</Text>
                </View>
                <View style={styles.ingredientDetails}>
                    <Text style={styles.detailText}>
                        {t('stock', { grams: item.gramsInStock })} • {t('perPkg', { grams: item.gramsPerPackage })}
                    </Text>
                    {section ? (
                        <Tag label={`${section}. ${sectionNames[section] || t('section', { num: section })}`} />
                    ) : null}
                </View>
            </SelectableRow>
        );
    };

    // What the list shows: everything, or the names matching the search.
    const shown = ingredients.filter(item => matchesSearch(item.name, search));
    const shownIds = shown.map(item => item.id);

    return (
        <SafeAreaView testID="screen-ingredients" edges={TAB_SCREEN_EDGES} style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <View style={styles.header}>
                <ScreenHeader title={t('title')} />
            </View>

            {ingredients.length > 0 ? <SearchField value={search} onChangeText={setSearch} testID="ingredients-search" /> : null}

            <FlatList
                data={shown}
                renderItem={renderIngredient}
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
                    testIDPrefix="ingredients-selection"
                />
            ) : (
                <FloatingAddButton testID="ingredients-add" onPress={() => openModal(null)} accessibilityLabel={t('add')} />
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
    ingredientHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 10,
        marginBottom: 4,
    },
    ingredientName: {
        ...TEXT.listItem,
        color: colors.text,
        flexShrink: 1,
    },
    price: {
        ...TEXT.link,
        color: colors.primaryText,
    },
    ingredientDetails: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 8,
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

export default IngredientsScreen;
