import React, { useState, useCallback } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, StatusBar, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { loadAllIngredients, deleteIngredient, saveIngredient, updateIngredient, loadSectionNames } from '@core/storage';
import type { Ingredient, IngredientInput, SectionNames } from '@core/storage/types';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import AddIngredientModal from '@features/ingredients/AddIngredientModal';
import BottomNav, { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import type { RootScreenProps } from '@navigation/types';
import { PlusIcon } from '@shared/icons';
import strings from './IngredientsScreen.i18n';
import { TOP_FADE_HEIGHT } from '@core/constants';
import TabSwipeArea from '@shared/TabSwipeArea';
import SearchField from '@shared/SearchField';
import { matchesSearch } from '@core/utils/search';

// Alphabetical, ignoring case and accents ("apple" next to "Äpfel").
const byName = (a: Ingredient, b: Ingredient): number => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

/**
 * The ingredient list, alphabetical, with stock, package size, price per kilo
 * and store section. Tap to edit, long-press to delete, + to add.
 * @param props - Screen props from the navigator
 * @returns Rendered ingredients screen
 */
const IngredientsScreen = ({ navigation }: RootScreenProps<'Ingredients'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const [ingredients, setIngredients] = useState<Ingredient[]>([]);
    const [search, setSearch] = useState('');
    const [modalVisible, setModalVisible] = useState(false);
    const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
    const [sectionNames, setSectionNames] = useState<SectionNames>({});

    const handleTabPress = (tabId: TabId): void => {
        if (tabId !== 'ingredients') {
            navigation.navigate(TAB_ROUTES[tabId]);
        }
    };

    // Ingredients and section names; the form may have renamed sections.
    const reload = useCallback(async (): Promise<void> => {
        const [loadedIngredients, loadedNames] = await Promise.all([loadAllIngredients(), loadSectionNames()]);
        setIngredients([...loadedIngredients].sort(byName));
        setSectionNames(loadedNames);
    }, []);

    useFocusEffect(
        useCallback(() => {
            reload();
        }, [reload]),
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

    // confirmAlert, not Alert.alert with buttons: those buttons do nothing on web.
    const handleDelete = (ingredient: Ingredient): void => {
        confirmAlert(t('deleteIngredient'), t('deleteConfirm', { name: ingredient.name }), async () => {
            const deleted = await deleteIngredient(ingredient.id);
            if (deleted) {
                reload();
            } else {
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
        return (
            <TouchableOpacity
                style={[styles.ingredientItem, { backgroundColor: colors.surface }]}
                onPress={() => openModal(item)}
                onLongPress={() => handleDelete(item)}
            >
                <View style={styles.ingredientInfo}>
                    <View style={styles.ingredientHeader}>
                        <Text style={[styles.ingredientName, { color: colors.text }]}>{item.name}</Text>
                        {section ? (
                            <View style={[styles.sectionBadge, { backgroundColor: colors.background }]}>
                                <Text style={[styles.sectionBadgeNum, { color: colors.primary }]}>{section}</Text>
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
                        <Text style={[styles.detailText, { color: colors.primary }]}>
                            {t('pricePerKg', { price: item.pricePerKg.toFixed(2) })}
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    // What the list shows: everything, or the names matching the search.
    const shown = ingredients.filter(item => matchesSearch(item.name, search));

    return (
        <SafeAreaView testID="screen-ingredients" style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <TabSwipeArea activeTab="ingredients" onTabPress={handleTabPress}>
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
            </TabSwipeArea>

            <TouchableOpacity
                testID="ingredients-add"
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => openModal(null)}
                activeOpacity={0.8}
            >
                <PlusIcon color={colors.onPrimary} size={28} strokeWidth={2.5} />
            </TouchableOpacity>

            <AddIngredientModal
                visible={modalVisible}
                onClose={closeModal}
                onSave={handleSave}
                initialData={editingIngredient}
                isEditing={editingIngredient !== null}
            />

            <BottomNav activeTab="ingredients" onTabPress={handleTabPress} />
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
        paddingBottom: 80,
    },
    ingredientItem: {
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
});

export default IngredientsScreen;
