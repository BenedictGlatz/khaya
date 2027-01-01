/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState, useCallback } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, StatusBar, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { loadAllDishes, loadAllIngredients, deleteIngredient, saveIngredient, updateIngredient, loadSectionNames } from '@core/storage';
import type { Ingredient, IngredientInput, SectionNames } from '@core/storage/types';
import { messageAlert } from '@core/utils/confirmAlert';
import ConfirmModal from '@shared/ConfirmModal';
import AddIngredientModal from '@features/ingredients/AddIngredientModal';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import SelectionBar from '@shared/SelectionBar';
import { BAR_BUTTON_CLEARANCE } from '@shared/BarButton';
import IconButton from '@shared/IconButton';
import ScreenHeader from '@shared/ScreenHeader';
import EmptyState from '@shared/EmptyState';
import { PlusIcon, TrashIcon } from '@shared/icons';
import IngredientSectionCard from '@features/ingredients/IngredientSectionCard';
import StockFilterTiles from '@features/ingredients/StockFilterTiles';
import type { StockFilter } from '@features/ingredients/StockFilterTiles';
import { groupIngredientsBySection, NO_SECTION, stockStatus } from '../stockState';
import type { IngredientSection } from '../stockState';
import { useSelection } from '@shared/useSelection';
import { tapFeedback } from '@core/haptics';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';
import strings from './IngredientsScreen.i18n';
import { dishesUsing, namedDishes } from '@features/ingredients/ingredientUse';
import { TOP_FADE_HEIGHT } from '@core/constants';
import SearchField, { SearchIcon } from '@shared/SearchField';
import { matchesSearch } from '@core/utils/search';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import TopFade from '@shared/TopFade';

// Alphabetical, ignoring case and accents ("apple" next to "Äpfel").
const byName = (a: Ingredient, b: Ingredient): number => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

/** Props of {@link IngredientsScreen}. */
export interface IngredientsScreenProps {
    /** Called whenever the ingredients are loaded, also after a change; keep it the same between renders. */
    onLoad?: () => void;
}

/**
 * What is in the pantry (#243, #448): the ingredients by store section, in the store's order,
 * each with its stock as a bar of packages; tiles count and filter those
 * running low and the empty ones. Tap to edit, + to add. A long press starts choosing
 * several ingredients, which are then deleted together.
 * @param props - Component props, see {@link IngredientsScreenProps}
 * @returns Rendered ingredients screen
 */
const IngredientsScreen = ({ onLoad }: IngredientsScreenProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [ingredients, setIngredients] = useState<Ingredient[]>([]);
    const [search, setSearch] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const [filter, setFilter] = useState<StockFilter>('all');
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
        onLoad?.();
    }, [onLoad]);

    useLoadWhenShown(
        useCallback(() => {
            reload();
            // Leaving the page ends a selection, so it never waits unseen.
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
                messageAlert(t('common:error'), t('errorUpdate'), 'warning');
                return;
            }
            // The form saves itself while it is open.
            await reload();
        } else {
            const result = await saveIngredient(ingredient);
            if (!result.success) {
                messageAlert(t('common:error'), t('errorSave'), 'warning');
                return;
            }
            closeModal();
        }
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

    // The ingredients waiting for the answer to "delete?", with the question; null while not asking.
    const [pendingDelete, setPendingDelete] = useState<{ ids: number[]; message: string } | null>(null);

    // Asks once for all the chosen ingredients, in the app's own dialog.
    const handleDeleteSelected = async (): Promise<void> => {
        const ids = [...selection.selectedIds];
        setPendingDelete({ ids, message: await deleteMessage(ids) });
    };

    // Deletes the ingredients the user agreed to delete.
    const deletePending = async (): Promise<void> => {
        const ids = pendingDelete?.ids ?? [];
        setPendingDelete(null);
        let failures = 0;
        for (const id of ids) {
            const deleted = await deleteIngredient(id);
            if (!deleted) failures += 1;
        }
        clearSelection();
        reload();
        if (failures > 0) {
            messageAlert(t('common:error'), t('errorDelete'), 'warning');
        }
    };

    const openModal = (ingredient: Ingredient | null): void => {
        setEditingIngredient(ingredient);
        setModalVisible(true);
    };

    // A tap opens the ingredient, or, while choosing, chooses it or lets it go.
    const handlePressIngredient = (ingredient: Ingredient): void => {
        if (selection.selecting) {
            choose(ingredient.id);
        } else {
            openModal(ingredient);
        }
    };

    // The counts of the tiles, over every ingredient.
    const counts: Record<StockFilter, number> = { all: ingredients.length, low: 0, empty: 0 };
    for (const ingredient of ingredients) {
        const status = stockStatus(ingredient);
        if (status !== 'ok') counts[status] += 1;
    }
    // What the list shows: the names matching the search, of the chosen stock
    // status, by store section.
    const shown = ingredients.filter(item => matchesSearch(item.name, search) && (filter === 'all' || stockStatus(item) === filter));
    const shownIds = shown.map(item => item.id);
    const sections = groupIngredientsBySection(shown, sectionNames);
    const sectionTitle = (section: IngredientSection): string => {
        if (section.key === NO_SECTION) return t('noSection');
        return section.name || t('section', { num: section.key });
    };

    return (
        <SafeAreaView testID="screen-ingredients" edges={TAB_SCREEN_EDGES} style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <View style={styles.header}>
                <ScreenHeader title={t('title')}>
                    {ingredients.length > 0 ? (
                        <IconButton testID="ingredients-search-open" onPress={() => setSearchOpen(open => !open)} accessibilityLabel={t('search')}>
                            <SearchIcon color={colors.text} />
                        </IconButton>
                    ) : null}
                    {selection.selecting ? null : (
                        <IconButton accent testID="ingredients-add" onPress={() => openModal(null)} accessibilityLabel={t('add')}>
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
                    testIDPrefix="ingredients-selection"
                />
            ) : null}

            {searchOpen || search ? <SearchField value={search} onChangeText={setSearch} testID="ingredients-search" autoFocus /> : null}

            <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
                {ingredients.length > 0 ? <StockFilterTiles counts={counts} selected={filter} onSelect={setFilter} /> : null}
                {sections.map(section => (
                    <IngredientSectionCard
                        key={section.key}
                        section={section}
                        title={sectionTitle(section)}
                        selecting={selection.selecting}
                        isSelected={selection.isSelected}
                        onPressIngredient={handlePressIngredient}
                        onLongPressIngredient={ingredient => choose(ingredient.id)}
                    />
                ))}
                {ingredients.length === 0 ? (
                    <EmptyState title={t('emptyTitle')} message={t('empty')} actionLabel={t('add')} onAction={() => openModal(null)} actionTestID="ingredients-empty-add" />
                ) : null}
                {ingredients.length > 0 && sections.length === 0 ? (
                    <Text style={styles.emptyText}>{search ? t('noMatches', { search }) : t('noneInFilter')}</Text>
                ) : null}
            </ScrollView>


            <ConfirmModal
                visible={pendingDelete !== null}
                danger
                icon={<TrashIcon color={colors.errorText} size={24} />}
                title={t('deleteTitle', { count: pendingDelete?.ids.length ?? 0 })}
                message={pendingDelete?.message ?? ''}
                confirmText={t('common:delete')}
                onConfirm={deletePending}
                onCancel={() => setPendingDelete(null)}
            />

            <AddIngredientModal
                visible={modalVisible}
                onClose={closeModal}
                onSave={handleSave}
                initialData={editingIngredient}
                isEditing={editingIngredient !== null}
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
    listContent: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 4,
        paddingBottom: BAR_BUTTON_CLEARANCE + ASSISTANT_ROOM,
        gap: SECTION_GAP,
    },
    emptyText: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        textAlign: 'center',
        paddingTop: 40,
    },
});

export default IngredientsScreen;
