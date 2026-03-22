import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, StatusBar, TouchableOpacity, FlatList, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { loadAllIngredients, deleteIngredient, saveIngredient, updateIngredient, loadSectionNames } from '../utils/storage';
import AddIngredientModal from '../components/AddIngredientModal';
import BottomNav from '../components/BottomNav';

const PlusIcon = ({ color }) => (
    <Svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <Path d="M12 5V19M5 12H19" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
);

/**
 * Ingredients management screen with CRUD operations, stock tracking, and section categorization.
 * @param {object} props - Component props
 * @param {object} props.navigation - React Navigation navigation object
 * @returns {React.ReactElement} Rendered ingredients screen
 */
const IngredientsScreen = ({ navigation }) => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslation();
    const [ingredients, setIngredients] = useState([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingIngredient, setEditingIngredient] = useState(null);
    const [sectionNames, setSectionNames] = useState({});

    const handleTabPress = (tabId) => {
        switch (tabId) {
            case 'planner':
                navigation.navigate('Diet');
                break;
            case 'cart':
                navigation.navigate('Cart');
                break;
            case 'dishes':
                navigation.navigate('Dishes');
                break;
            case 'home':
                navigation.navigate('Dashboard');
                break;
            default:
                break;
        }
    };

    const loadIngredients = async () => {
        const data = await loadAllIngredients();
        const sorted = [...data].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
        setIngredients(sorted);
    };

    const loadNames = async () => {
        const names = await loadSectionNames();
        setSectionNames(names);
    };

    useFocusEffect(
        useCallback(() => {
            loadIngredients();
            loadNames();
        }, []),
    );

    const handleAddIngredient = async (ingredientData) => {
        const result = await saveIngredient(ingredientData);
        if (result.success) {
            setModalVisible(false);
            loadIngredients();
        } else {
            Alert.alert(t('common.error'), t('ingredients.errorSave'));
        }
    };

    const handleEditIngredient = async (ingredientData) => {
        const success = await updateIngredient(editingIngredient.id, ingredientData);
        if (success) {
            setModalVisible(false);
            setEditingIngredient(null);
            loadIngredients();
        } else {
            Alert.alert(t('common.error'), t('ingredients.errorUpdate'));
        }
    };

    const handleDeleteIngredient = (id, name) => {
        Alert.alert(
            t('ingredients.deleteIngredient'),
            t('ingredients.deleteConfirm', { name }),
            [
                { text: t('common.cancel'), style: 'cancel' },
                {
                    text: t('common.delete'),
                    style: 'destructive',
                    onPress: async () => {
                        const success = await deleteIngredient(id);
                        if (success) {
                            loadIngredients();
                        } else {
                            Alert.alert(t('common.error'), t('ingredients.errorDelete'));
                        }
                    },
                },
            ],
        );
    };

    const openAddModal = () => {
        setEditingIngredient(null);
        setModalVisible(true);
    };

    const openEditModal = (ingredient) => {
        setEditingIngredient(ingredient);
        setModalVisible(true);
    };

    const renderIngredient = ({ item }) => {
        const secNum = item.storeSection;
        const secLabel = secNum ? (sectionNames[secNum] || t('ingredients.section', { num: secNum })) : null;
        return (
            <TouchableOpacity
                style={[styles.ingredientItem, { backgroundColor: colors.surface }]}
                onPress={() => openEditModal(item)}
                onLongPress={() => handleDeleteIngredient(item.id, item.name)}
            >
                <View style={styles.ingredientInfo}>
                    <View style={styles.ingredientHeader}>
                        <Text style={[styles.ingredientName, { color: colors.text }]}>{item.name}</Text>
                        {secNum ? (
                            <View style={[styles.sectionBadge, { backgroundColor: colors.background }]}>
                                <Text style={[styles.sectionBadgeNum, { color: colors.primary }]}>
                                    {secNum}
                                </Text>
                                <Text style={[styles.sectionBadgeText, { color: colors.textSecondary }]}
                                    numberOfLines={1}>
                                    {secLabel}
                                </Text>
                            </View>
                        ) : null}
                    </View>
                    <View style={styles.ingredientDetails}>
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                            {t('ingredients.stock', { grams: item.gramsInStock })}
                        </Text>
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}> | </Text>
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                            {t('ingredients.perPkg', { grams: item.gramsPerPackage })}
                        </Text>
                        <Text style={[styles.detailText, { color: colors.textSecondary }]}> | </Text>
                        <Text style={[styles.detailText, { color: colors.primary }]}>
                            {t('ingredients.pricePerKg', { price: item.pricePerKg?.toFixed(2) })}
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar
                barStyle={isDarkMode ? 'light-content' : 'dark-content'}
                backgroundColor={colors.background}
            />

            {/* Header */}
            <View style={styles.header}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>{t('ingredients.header')}</Text>
            </View>

            {/* Ingredients List */}
            <FlatList
                data={ingredients}
                renderItem={renderIngredient}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                            {t('ingredients.empty')}
                        </Text>
                    </View>
                }
            />

            {/* FAB - Add Button */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={openAddModal}
                activeOpacity={0.8}
            >
                <PlusIcon color={colors.background} />
            </TouchableOpacity>

            {/* Add/Edit Modal */}
            <AddIngredientModal
                visible={modalVisible}
                onClose={() => {
                    setModalVisible(false);
                    setEditingIngredient(null);
                    loadIngredients();
                    loadNames();
                }}
                onSave={editingIngredient ? handleEditIngredient : handleAddIngredient}
                initialData={editingIngredient}
                isEditing={!!editingIngredient}
            />

            {/* Bottom Navigation */}
            <BottomNav activeTab="ingredients" onTabPress={handleTabPress} />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
