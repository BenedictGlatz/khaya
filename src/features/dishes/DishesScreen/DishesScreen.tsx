import React, { useState, useCallback } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, StatusBar, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { loadAllDishes, deleteDish, saveDish, updateDish, getDishById } from '@core/storage';
import type { Dish, DishInput } from '@core/storage/types';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import BottomNav, { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import AddDishModal from '@features/dishes/AddDishModal';
import type { RootScreenProps } from '@navigation/types';
import { PlusIcon } from '@shared/icons';
import strings from './DishesScreen.i18n';
import { TOP_FADE_HEIGHT } from '@core/constants';
import TabSwipeArea from '@shared/TabSwipeArea';
import SearchField from '@shared/SearchField';
import { matchesSearch } from '@core/utils/search';

/**
 * The list of dishes with their calories, macros, price and servings. Tap a
 * dish to edit it, long-press to delete it, + to create one.
 * @param props - Screen props from the navigator
 * @returns Rendered dishes screen
 */
const DishesScreen = ({ navigation }: RootScreenProps<'Dishes'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const [dishes, setDishes] = useState<Dish[]>([]);
    const [search, setSearch] = useState('');
    const [modalVisible, setModalVisible] = useState(false);
    // The dish open in the modal, with its ingredient lines; null while creating.
    const [editingDish, setEditingDish] = useState<Dish | null>(null);

    const handleTabPress = (tabId: TabId): void => {
        if (tabId !== 'dishes') {
            navigation.navigate(TAB_ROUTES[tabId]);
        }
    };

    const reloadDishes = useCallback(async (): Promise<void> => {
        setDishes(await loadAllDishes());
    }, []);

    useFocusEffect(
        useCallback(() => {
            reloadDishes();
        }, [reloadDishes]),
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

    // confirmAlert, not Alert.alert with buttons: those buttons do nothing on web.
    const handleDelete = (dish: Dish): void => {
        confirmAlert(t('deleteDish'), t('deleteConfirm', { name: dish.name }), async () => {
            const deleted = await deleteDish(dish.id);
            if (deleted) {
                reloadDishes();
            } else {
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

    const renderDish = ({ item }: { item: Dish }): ReactElement => (
        <TouchableOpacity
            style={[styles.dishItem, { backgroundColor: colors.surface }]}
            onPress={() => openEditModal(item)}
            onLongPress={() => handleDelete(item)}
        >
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
        </TouchableOpacity>
    );

    // What the list shows: everything, or the names matching the search.
    const shown = dishes.filter(item => matchesSearch(item.name, search));

    return (
        <SafeAreaView testID="screen-dishes" style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <TabSwipeArea activeTab="dishes" onTabPress={handleTabPress}>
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
            </TabSwipeArea>

            <TouchableOpacity
                testID="dishes-add"
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={openAddModal}
                activeOpacity={0.8}
            >
                <PlusIcon color={colors.onPrimary} size={28} strokeWidth={2.5} />
            </TouchableOpacity>

            <AddDishModal
                visible={modalVisible}
                onClose={closeModal}
                onSave={handleSave}
                initialData={editingDish}
                isEditing={editingDish !== null}
            />

            <BottomNav activeTab="dishes" onTabPress={handleTabPress} />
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
        paddingBottom: 140,
    },
    dishItem: {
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

export default DishesScreen;
