import React, { useState, useEffect } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Pressable,
    ScrollView,
    Alert,
    KeyboardAvoidingView,
    Platform,
    FlatList,
} from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@theme/ThemeContext';
import { loadAllIngredients } from '@core/storage';
import InputField from '@shared/InputField';
import Button from '@shared/Button';

const CloseIcon = ({ color }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path d="M18 6L6 18M6 6L18 18" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

const PlusIcon = ({ color }) => (
    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <Path d="M12 5V19M5 12H19" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

const TrashIcon = ({ color }) => (
    <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <Path d="M3 6H21M8 6V4C8 3 9 2 10 2H14C15 2 16 3 16 4V6M19 6V20C19 21 18 22 17 22H7C6 22 5 21 5 20V6"
            stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * Modal for creating or editing a dish with ingredient selection.
 * @param {object} props - Component props
 * @param {boolean} props.visible - Whether the modal is visible
 * @param {Function} props.onClose - Callback to close the modal
 * @param {Function} props.onSave - Callback with dish data when saved
 * @param {object} [props.initialData] - Pre-filled dish data for editing
 * @param {boolean} [props.isEditing] - Whether editing an existing dish
 * @returns {React.ReactElement} Rendered add/edit dish modal
 */
const AddDishModal = ({ visible, onClose, onSave, initialData, isEditing }) => {
    const { colors } = useTheme();
    const { t } = useTranslation();

    const [name, setName] = useState('');
    const [servings, setServings] = useState('1');
    const [dishIngredients, setDishIngredients] = useState([]);
    const [availableIngredients, setAvailableIngredients] = useState([]);
    const [showIngredientPicker, setShowIngredientPicker] = useState(false);

    useEffect(() => {
        const init = async () => {
            const data = await loadAllIngredients();
            setAvailableIngredients(data);

            if (initialData) {
                setName(initialData.name || '');
                setServings(initialData.servings?.toString() || '1');

                // Hydrate ingredients with nutritional data from the ingredient database
                const hydrated = (initialData.ingredients || []).map(ing => {
                    if (ing.caloriesPer100g !== undefined && ing.ingredientName) return ing;
                    const full = data.find(a => a.id === ing.ingredientId);
                    if (full) {
                        return {
                            ...ing,
                            ingredientName: full.name,
                            caloriesPer100g: full.caloriesPer100g,
                            proteinPer100g: full.proteinPer100g,
                            carbsPer100g: full.carbsPer100g,
                            fatPer100g: full.fatPer100g,
                            pricePerKg: full.pricePerKg,
                        };
                    }
                    return ing;
                });
                setDishIngredients(hydrated);
            } else {
                resetForm();
            }
        };
        if (visible) {
            init();
        }
    }, [initialData, visible]);

    const resetForm = () => {
        setName('');
        setServings('1');
        setDishIngredients([]);
    };

    const addIngredient = (ingredient) => {
        // Check if already added
        if (dishIngredients.some(i => i.ingredientId === ingredient.id)) {
            Alert.alert(t('components.addDish.alreadyAdded'), t('components.addDish.alreadyAddedMessage'));
            return;
        }

        setDishIngredients([...dishIngredients, {
            ingredientId: ingredient.id,
            ingredientName: ingredient.name,
            grams: 100,
            caloriesPer100g: ingredient.caloriesPer100g,
            proteinPer100g: ingredient.proteinPer100g,
            carbsPer100g: ingredient.carbsPer100g,
            fatPer100g: ingredient.fatPer100g,
            pricePerKg: ingredient.pricePerKg,
        }]);
        setShowIngredientPicker(false);
    };

    const removeIngredient = (index) => {
        const newIngredients = [...dishIngredients];
        newIngredients.splice(index, 1);
        setDishIngredients(newIngredients);
    };

    const updateIngredientGrams = (index, grams) => {
        const newIngredients = [...dishIngredients];
        newIngredients[index].grams = parseFloat(grams) || 0;
        setDishIngredients(newIngredients);
    };

    const calculateTotals = () => {
        let calories = 0, protein = 0, carbs = 0, fat = 0, price = 0;

        for (const item of dishIngredients) {
            const multiplier = item.grams / 100;
            calories += (item.caloriesPer100g || 0) * multiplier;
            protein += (item.proteinPer100g || 0) * multiplier;
            carbs += (item.carbsPer100g || 0) * multiplier;
            fat += (item.fatPer100g || 0) * multiplier;
            price += ((item.pricePerKg || 0) / 1000) * item.grams;
        }

        return { calories, protein, carbs, fat, price };
    };

    const handleSave = () => {
        if (!name.trim()) {
            Alert.alert(t('common.error'), t('components.addDish.errorName'));
            return;
        }
        if (dishIngredients.length === 0) {
            Alert.alert(t('common.error'), t('components.addDish.errorIngredients'));
            return;
        }

        const dishData = {
            name: name.trim(),
            servings: parseInt(servings) || 1,
            ingredients: dishIngredients.map(i => ({
                ingredientId: i.ingredientId,
                grams: i.grams,
            })),
        };

        onSave(dishData);
        if (!isEditing) {
            resetForm();
        }
    };

    const totals = calculateTotals();

    const renderIngredientItem = ({ item, index }) => (
        <View style={[styles.ingredientRow, { backgroundColor: colors.surfaceLight }]}>
            <View style={styles.ingredientInfo}>
                <Text style={[styles.ingredientName, { color: colors.text }]}>
                    {item.ingredientName}
                </Text>
                <Text style={[styles.ingredientMacros, { color: colors.textSecondary }]}>
                    {t('components.addDish.ingredientMacro', { calories: Math.round((item.caloriesPer100g / 100) * item.grams), protein: Math.round(((item.proteinPer100g || 0) / 100) * item.grams), carbs: Math.round(((item.carbsPer100g || 0) / 100) * item.grams), fat: Math.round(((item.fatPer100g || 0) / 100) * item.grams) })}
                </Text>
            </View>
            <View style={styles.gramsInputContainer}>
                <View style={styles.gramsInput}>
                    <InputField
                        value={item.grams.toString()}
                        onChangeText={(val) => updateIngredientGrams(index, val)}
                        keyboardType="numeric"
                        style={{ marginBottom: 0 }}
                    />
                </View>
                <Text style={[styles.gramLabel, { color: colors.textSecondary }]}>{t('components.addDish.gram')}</Text>
            </View>
            <Pressable
                style={styles.removeButton}
                onPress={() => removeIngredient(index)}
            >
                <TrashIcon color={colors.error || '#FF6B6B'} />
            </Pressable>
        </View>
    );

    const handlePickerItemPress = (ingredient) => {
        addIngredient(ingredient);
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="pageSheet"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <View style={[styles.container, { backgroundColor: colors.background }]}>
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={[styles.title, { color: colors.text }]}>
                            {isEditing ? t('components.addDish.editDish') : t('components.addDish.createDish')}
                        </Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <CloseIcon color={colors.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={styles.content}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Basic Info */}
                        <View style={styles.section}>
                            <InputField
                                label={t('components.addDish.dishName')}
                                value={name}
                                onChangeText={setName}
                                placeholder={t('components.addDish.dishNamePlaceholder')}
                            />

                            <InputField
                                label={t('components.addDish.servings')}
                                value={servings}
                                onChangeText={setServings}
                                placeholder="1"
                                keyboardType="numeric"
                            />
                        </View>

                        {/* Ingredients Section */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                                    {t('components.addDish.ingredients')}
                                </Text>
                                <TouchableOpacity
                                    style={[styles.addButton, { backgroundColor: colors.primary }]}
                                    onPress={() => setShowIngredientPicker(true)}
                                >
                                    <PlusIcon color="#0F0F0F" />
                                    <Text style={styles.addButtonText}>{t('common.add')}</Text>
                                </TouchableOpacity>
                            </View>

                            {dishIngredients.length === 0 ? (
                                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                                    {t('components.addDish.noIngredients')}
                                </Text>
                            ) : (
                                dishIngredients.map((item, index) => (
                                    <View key={index}>
                                        {renderIngredientItem({ item, index })}
                                    </View>
                                ))
                            )}
                        </View>

                        {/* Totals Summary */}
                        {dishIngredients.length > 0 && (
                            <View style={[styles.totalsCard, { backgroundColor: colors.surface }]}>
                                <Text style={[styles.totalsTitle, { color: colors.text }]}>
                                    {t('components.addDish.nutritionalSummary')}
                                </Text>
                                <View style={styles.totalsRow}>
                                    <View style={styles.totalItem}>
                                        <Text style={[styles.totalValue, { color: colors.primary }]}>
                                            {Math.round(totals.calories)}
                                        </Text>
                                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                                            kcal
                                        </Text>
                                    </View>
                                    <View style={styles.totalItem}>
                                        <Text style={[styles.totalValue, { color: colors.text }]}>
                                            {Math.round(totals.protein)}g
                                        </Text>
                                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                                            {t('common.protein')}
                                        </Text>
                                    </View>
                                    <View style={styles.totalItem}>
                                        <Text style={[styles.totalValue, { color: colors.text }]}>
                                            {Math.round(totals.carbs)}g
                                        </Text>
                                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                                            {t('common.carbs')}
                                        </Text>
                                    </View>
                                    <View style={styles.totalItem}>
                                        <Text style={[styles.totalValue, { color: colors.text }]}>
                                            {Math.round(totals.fat)}g
                                        </Text>
                                        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                                            {t('common.fat')}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={[styles.priceTotal, { color: colors.primary }]}>
                                    {t('components.addDish.totalCost', { price: totals.price.toFixed(2) })}
                                </Text>
                            </View>
                        )}
                    </ScrollView>

                    {/* Action Buttons */}
                    <View style={styles.footer}>
                        <Button
                            title={isEditing ? t('components.addDish.updateDish') : t('components.addDish.createDish')}
                            onPress={handleSave}
                        />
                    </View>

                    {/* Ingredient Picker - inline overlay instead of nested Modal for web compat */}
                    {showIngredientPicker && (
                        <View style={styles.pickerOverlay}>
                            <Pressable
                                style={styles.pickerBackdrop}
                                onPress={() => setShowIngredientPicker(false)}
                            />
                            <View style={[styles.pickerContainer, { backgroundColor: colors.background }]}>
                                <View style={styles.pickerHeader}>
                                    <Text style={[styles.pickerTitle, { color: colors.text }]}>
                                        {t('components.addDish.selectIngredient')}
                                    </Text>
                                    <TouchableOpacity onPress={() => setShowIngredientPicker(false)}>
                                        <CloseIcon color={colors.text} />
                                    </TouchableOpacity>
                                </View>
                                {availableIngredients.length === 0 ? (
                                    <Text style={[styles.emptyPickerText, { color: colors.textSecondary }]}>
                                        {t('components.addDish.noIngredientsAvailable')}
                                    </Text>
                                ) : (
                                    <ScrollView contentContainerStyle={styles.pickerList}>
                                        {availableIngredients.map((ingredient) => (
                                            <Pressable
                                                key={ingredient.id.toString()}
                                                style={[styles.pickerItem, { backgroundColor: colors.surface }]}
                                                onPress={() => handlePickerItemPress(ingredient)}
                                            >
                                                <Text style={[styles.pickerItemText, { color: colors.text }]}>{ingredient.name}</Text>
                                                <Text style={[styles.pickerItemDetail, { color: colors.textSecondary }]}>
                                                    {t('components.addDish.kcalPer100g', { kcal: ingredient.caloriesPer100g })}
                                                </Text>
                                            </Pressable>
                                        ))}
                                    </ScrollView>
                                )}
                            </View>
                        </View>
                    )}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    title: {
        fontSize: 20,
        fontWeight: '600',
    },
    closeButton: {
        padding: 8,
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    section: {
        marginTop: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        gap: 4,
    },
    addButtonText: {
        color: '#0F0F0F',
        fontWeight: '600',
        fontSize: 14,
    },
    ingredientRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 8,
        marginBottom: 8,
    },
    ingredientInfo: {
        flex: 1,
        flexShrink: 1,
    },
    ingredientName: {
        fontSize: 14,
        fontWeight: '500',
    },
    ingredientMacros: {
        fontSize: 12,
        marginTop: 2,
    },
    gramsInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 8,
        flexShrink: 0,
    },
    gramsInput: {
        width: 80,
    },
    gramLabel: {
        fontSize: 14,
        fontWeight: '500',
        marginLeft: 8,
    },
    removeButton: {
        padding: 8,
    },
    emptyText: {
        textAlign: 'center',
        fontStyle: 'italic',
        paddingVertical: 20,
    },
    totalsCard: {
        padding: 16,
        borderRadius: 12,
        marginTop: 24,
        marginBottom: 16,
    },
    totalsTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    totalsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 12,
    },
    totalItem: {
        alignItems: 'center',
    },
    totalValue: {
        fontSize: 18,
        fontWeight: '600',
    },
    totalLabel: {
        fontSize: 12,
        marginTop: 2,
    },
    priceTotal: {
        textAlign: 'center',
        fontSize: 14,
        fontWeight: '600',
    },
    footer: {
        padding: 20,
        paddingBottom: 32,
    },
    pickerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'flex-end',
        zIndex: 100,
    },
    pickerBackdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    pickerContainer: {
        maxHeight: '70%',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 32,
    },
    pickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    pickerTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    pickerList: {
        padding: 16,
    },
    pickerItem: {
        padding: 16,
        borderRadius: 8,
        marginBottom: 8,
    },
    pickerItemText: {
        fontSize: 16,
        fontWeight: '500',
    },
    pickerItemDetail: {
        fontSize: 13,
        marginTop: 2,
    },
    emptyPickerText: {
        textAlign: 'center',
        padding: 32,
        fontStyle: 'italic',
    },
});

export default AddDishModal;
