import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, StatusBar, TouchableOpacity, FlatList, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { loadAllDishes, deleteDish, saveDish, updateDish, getDishById } from '../utils/storage';
import BottomNav from '../components/BottomNav';
import AddDishModal from '../components/AddDishModal';

const PlusIcon = ({ color }) => (
    <Svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <Path d="M12 5V19M5 12H19" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
);

const DishesScreen = ({ navigation }) => {
    const { colors, isDarkMode } = useTheme();
    const [dishes, setDishes] = useState([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingDish, setEditingDish] = useState(null);

    const handleTabPress = (tabId) => {
        switch (tabId) {
            case 'planner':
                navigation.navigate('Diet');
                break;
            case 'cart':
                navigation.navigate('Cart');
                break;
            case 'home':
                navigation.navigate('Dashboard');
                break;
            case 'ingredients':
                navigation.navigate('Ingredients');
                break;
            default:
                break;
        }
    };

    const loadDishes = async () => {
        const data = await loadAllDishes();
        setDishes(data);
    };

    useFocusEffect(
        useCallback(() => {
            loadDishes();
        }, [])
    );

    const handleAddDish = async (dishData) => {
        const result = await saveDish(dishData);
        if (result.success) {
            setModalVisible(false);
            loadDishes();
        } else {
            Alert.alert('Error', 'Failed to save dish');
        }
    };

    const handleEditDish = async (dishData) => {
        const success = await updateDish(editingDish.id, dishData);
        if (success) {
            setModalVisible(false);
            setEditingDish(null);
            loadDishes();
        } else {
            Alert.alert('Error', 'Failed to update dish');
        }
    };

    const handleDeleteDish = (id, name) => {
        Alert.alert(
            'Delete Dish',
            `Are you sure you want to delete "${name}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        const success = await deleteDish(id);
                        if (success) {
                            loadDishes();
                        } else {
                            Alert.alert('Error', 'Failed to delete dish');
                        }
                    }
                }
            ]
        );
    };

    const openAddModal = () => {
        setEditingDish(null);
        setModalVisible(true);
    };

    const openEditModal = async (dish) => {
        // Load full dish with ingredients
        const fullDish = await getDishById(dish.id);
        setEditingDish(fullDish);
        setModalVisible(true);
    };

    const renderDish = ({ item }) => (
        <TouchableOpacity
            style={[styles.dishItem, { backgroundColor: colors.surface }]}
            onPress={() => openEditModal(item)}
            onLongPress={() => handleDeleteDish(item.id, item.name)}
        >
            <View style={styles.dishInfo}>
                <Text style={[styles.dishName, { color: colors.text }]}>{item.name}</Text>
                <View style={styles.dishDetails}>
                    <Text style={[styles.detailText, { color: colors.primary }]}>
                        {Math.round(item.totalCalories)} kcal
                    </Text>
                    <Text style={[styles.detailText, { color: colors.textSecondary }]}> • </Text>
                    <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                        P: {Math.round(item.totalProtein)}g
                    </Text>
                    <Text style={[styles.detailText, { color: colors.textSecondary }]}> • </Text>
                    <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                        C: {Math.round(item.totalCarbs)}g
                    </Text>
                    <Text style={[styles.detailText, { color: colors.textSecondary }]}> • </Text>
                    <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                        F: {Math.round(item.totalFat)}g
                    </Text>
                </View>
                <Text style={[styles.priceText, { color: colors.textSecondary }]}>
                    €{item.totalPrice?.toFixed(2)} • {item.servings} serving{item.servings > 1 ? 's' : ''}
                </Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar
                barStyle={isDarkMode ? "light-content" : "dark-content"}
                backgroundColor={colors.background}
            />

            {/* Header */}
            <View style={styles.header}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Dishes</Text>
            </View>

            {/* Dishes List */}
            <FlatList
                data={dishes}
                renderItem={renderDish}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                            No dishes yet. Tap + to create one!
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
            <AddDishModal
                visible={modalVisible}
                onClose={() => {
                    setModalVisible(false);
                    setEditingDish(null);
                }}
                onSave={editingDish ? handleEditDish : handleAddDish}
                initialData={editingDish}
                isEditing={!!editingDish}
            />

            {/* Bottom Navigation */}
            <BottomNav activeTab="dishes" onTabPress={handleTabPress} />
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
        bottom: 100,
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
