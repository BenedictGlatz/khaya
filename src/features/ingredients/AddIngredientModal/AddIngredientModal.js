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
    TextInput,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@theme/ThemeContext';
import { loadSectionNames, saveSectionNames, deleteSection } from '@core/storage';
import InputField from '@shared/InputField';
import Button from '@shared/Button';
import ConfirmModal from '@shared/ConfirmModal';
import { styles } from './AddIngredientModal.styles';

const CloseIcon = ({ color }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path d="M18 6L6 18M6 6L18 18" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

const PlusIcon = ({ color }) => (
    <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <Path d="M12 5V19M5 12H19" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
);

const TrashIcon = ({ color }) => (
    <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <Path d="M3 6H5H21M19 6V20C19 21.1 18.1 22 17 22H7C5.9 22 5 21.1 5 20V6M8 6V4C8 2.9 8.9 2 10 2H14C15.1 2 16 2.9 16 4V6"
            stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

/**
 * Modal for creating or editing an ingredient with nutritional values and store section.
 * @param {object} props - Component props
 * @param {boolean} props.visible - Whether the modal is visible
 * @param {Function} props.onClose - Callback to close the modal
 * @param {Function} props.onSave - Callback with ingredient data when saved
 * @param {object} [props.initialData] - Pre-filled ingredient data for editing
 * @param {boolean} [props.isEditing] - Whether editing an existing ingredient
 * @returns {React.ReactElement} Rendered add/edit ingredient modal
 */
const AddIngredientModal = ({ visible, onClose, onSave, initialData, isEditing }) => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslation();

    const [name, setName] = useState('');
    const [gramsPerPackage, setGramsPerPackage] = useState('');
    const [gramsInStock, setGramsInStock] = useState('0');
    const [caloriesPer100g, setCaloriesPer100g] = useState('');
    const [proteinPer100g, setProteinPer100g] = useState('');
    const [carbsPer100g, setCarbsPer100g] = useState('');
    const [fatPer100g, setFatPer100g] = useState('');
    const [pricePerPackage, setPricePerPackage] = useState('');
    const [storeSection, setStoreSection] = useState('');
    const [deleteSectionKey, setDeleteSectionKey] = useState(null);

    // Shared section names loaded from storage
    const [sectionNames, setSectionNames] = useState({
        '1': 'Section 1', '2': 'Section 2', '3': 'Section 3',
        '4': 'Section 4', '5': 'Section 5',
    });

    // Load shared section names whenever modal opens
    useEffect(() => {
        if (visible) {
            loadSectionNames().then(setSectionNames);
        }
    }, [visible]);

    useEffect(() => {
        if (initialData) {
            setName(initialData.name || '');
            setGramsPerPackage(initialData.gramsPerPackage?.toString() || '');
            setGramsInStock(initialData.gramsInStock?.toString() || '0');
            setCaloriesPer100g(initialData.caloriesPer100g?.toString() || '');
            setProteinPer100g(initialData.proteinPer100g?.toString() || '');
            setCarbsPer100g(initialData.carbsPer100g?.toString() || '');
            setFatPer100g(initialData.fatPer100g?.toString() || '');
            setPricePerPackage(initialData.pricePerPackage?.toString() || '');
            setStoreSection(initialData.storeSection || '');
        } else {
            resetForm();
        }
    }, [initialData, visible]);

    const resetForm = () => {
        setName('');
        setGramsPerPackage('');
        setGramsInStock('0');
        setCaloriesPer100g('');
        setProteinPer100g('');
        setCarbsPer100g('');
        setFatPer100g('');
        setPricePerPackage('');
        setStoreSection('');
    };

    const sectionKeys = Object.keys(sectionNames).sort((a, b) => Number(a) - Number(b));

    const handleSectionNameChange = async (key, value) => {
        const updated = { ...sectionNames, [key]: value };
        setSectionNames(updated);
        await saveSectionNames(updated);
    };

    const handleAddSection = async () => {
        const nextNum = sectionKeys.length > 0
            ? String(Math.max(...sectionKeys.map(Number)) + 1)
            : '1';
        const updated = { ...sectionNames, [nextNum]: t('components.addIngredient.sectionPlaceholder', { num: nextNum }) };
        setSectionNames(updated);
        await saveSectionNames(updated);
        setStoreSection(nextNum);
    };

    const handleDeleteSection = async () => {
        if (!deleteSectionKey) return;
        const key = deleteSectionKey;
        const newNames = await deleteSection(key);
        if (newNames) {
            setSectionNames(newNames);
            if (storeSection === key) {
                setStoreSection('');
            } else {
                const currentNum = Number(storeSection);
                const deletedNum = Number(key);
                if (!isNaN(currentNum) && currentNum > deletedNum) {
                    setStoreSection(String(currentNum - 1));
                }
            }
        }
        setDeleteSectionKey(null);
    };

    const calculatePricePerKg = () => {
        const grams = parseFloat(gramsPerPackage);
        const price = parseFloat(pricePerPackage);
        if (grams > 0 && price > 0) {
            return (price / (grams / 1000)).toFixed(2);
        }
        return '0.00';
    };

    const handleSave = () => {
        if (!name.trim()) {
            Alert.alert(t('common:error'), t('components.addIngredient.errorName'));
            return;
        }
        if (!gramsPerPackage || parseFloat(gramsPerPackage) <= 0) {
            Alert.alert(t('common:error'), t('components.addIngredient.errorGrams'));
            return;
        }
        if (!caloriesPer100g || parseFloat(caloriesPer100g) < 0) {
            Alert.alert(t('common:error'), t('components.addIngredient.errorCalories'));
            return;
        }
        if (!proteinPer100g || parseFloat(proteinPer100g) < 0) {
            Alert.alert(t('common:error'), t('components.addIngredient.errorProtein'));
            return;
        }
        if (!carbsPer100g || parseFloat(carbsPer100g) < 0) {
            Alert.alert(t('common:error'), t('components.addIngredient.errorCarbs'));
            return;
        }
        if (!fatPer100g || parseFloat(fatPer100g) < 0) {
            Alert.alert(t('common:error'), t('components.addIngredient.errorFat'));
            return;
        }
        if (!pricePerPackage || parseFloat(pricePerPackage) <= 0) {
            Alert.alert(t('common:error'), t('components.addIngredient.errorPrice'));
            return;
        }

        onSave({
            name: name.trim(),
            gramsPerPackage: parseFloat(gramsPerPackage),
            gramsInStock: parseFloat(gramsInStock) || 0,
            caloriesPer100g: parseFloat(caloriesPer100g),
            proteinPer100g: parseFloat(proteinPer100g),
            carbsPer100g: parseFloat(carbsPer100g),
            fatPer100g: parseFloat(fatPer100g),
            pricePerPackage: parseFloat(pricePerPackage),
            storeSection: storeSection || null,
        });
        if (!isEditing) resetForm();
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
                    <View style={[styles.header, { borderBottomColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }]}>
                        <Text style={[styles.title, { color: colors.text }]}>
                            {isEditing ? t('components.addIngredient.editIngredient') : t('components.addIngredient.addIngredient')}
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
                            <Text style={[styles.sectionTitle, { color: colors.text }]}>
                                {t('components.addIngredient.basicInformation')}
                            </Text>

                            <InputField
                                label={t('components.addIngredient.ingredientName')}
                                value={name}
                                onChangeText={setName}
                                placeholder={t('components.addIngredient.ingredientNamePlaceholder')}
                            />

                            <View style={styles.row}>
                                <InputField
                                    label={t('components.addIngredient.gramsPerPackage')}
                                    value={gramsPerPackage}
                                    onChangeText={setGramsPerPackage}
                                    placeholder="500"
                                    keyboardType="numeric"
                                    suffix="g"
                                    style={styles.halfInput}
                                />
                                <InputField
                                    label={t('components.addIngredient.currentStock')}
                                    value={gramsInStock}
                                    onChangeText={setGramsInStock}
                                    placeholder="0"
                                    keyboardType="numeric"
                                    suffix="g"
                                    style={styles.halfInput}
                                />
                            </View>
                        </View>

                        {/* Nutritional Info */}
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: colors.text }]}>
                                {t('components.addIngredient.nutritionalValues')}
                            </Text>

                            <InputField
                                label={t('common:calories')}
                                value={caloriesPer100g}
                                onChangeText={setCaloriesPer100g}
                                placeholder="165"
                                keyboardType="numeric"
                                suffix="kcal"
                            />

                            <View style={styles.row}>
                                <InputField
                                    label={t('common:protein')}
                                    value={proteinPer100g}
                                    onChangeText={setProteinPer100g}
                                    placeholder="31"
                                    keyboardType="numeric"
                                    suffix="g"
                                    style={styles.thirdInput}
                                />
                                <InputField
                                    label={t('common:carbs')}
                                    value={carbsPer100g}
                                    onChangeText={setCarbsPer100g}
                                    placeholder="0"
                                    keyboardType="numeric"
                                    suffix="g"
                                    style={styles.thirdInput}
                                />
                                <InputField
                                    label={t('common:fat')}
                                    value={fatPer100g}
                                    onChangeText={setFatPer100g}
                                    placeholder="3.6"
                                    keyboardType="numeric"
                                    suffix="g"
                                    style={styles.thirdInput}
                                />
                            </View>
                        </View>

                        {/* Pricing */}
                        <View style={styles.section}>
                            <Text style={[styles.sectionTitle, { color: colors.text }]}>
                                {t('components.addIngredient.pricing')}
                            </Text>

                            <InputField
                                label={t('components.addIngredient.pricePerPackage')}
                                value={pricePerPackage}
                                onChangeText={setPricePerPackage}
                                placeholder="6.99"
                                keyboardType="numeric"
                                suffix="€"
                            />

                            <View style={[styles.calculatedPrice, { backgroundColor: colors.surface }]}>
                                <Text style={[styles.calculatedLabel, { color: colors.textSecondary }]}>
                                    {t('components.addIngredient.pricePerKg')}
                                </Text>
                                <Text style={[styles.calculatedValue, { color: colors.primary }]}>
                                    €{calculatePricePerKg()}
                                </Text>
                            </View>
                        </View>

                        {/* Store Section — BELOW pricing */}
                        <View style={[styles.section, { marginBottom: 32 }]}>
                            <Text style={[styles.sectionTitle, { color: colors.text }]}>
                                {t('components.addIngredient.storeSection')}
                            </Text>
                            <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
                                {t('components.addIngredient.storeSectionHint')}
                            </Text>

                            {/* "None" option */}
                            <TouchableOpacity
                                onPress={() => setStoreSection('')}
                                activeOpacity={0.8}
                                style={[
                                    styles.sectionRow,
                                    {
                                        backgroundColor: storeSection === ''
                                            ? colors.primary
                                            : colors.surface,
                                    },
                                ]}
                            >
                                <View style={[
                                    styles.numberBadge,
                                    {
                                        backgroundColor: storeSection === ''
                                            ? 'rgba(0,0,0,0.2)'
                                            : colors.background,
                                    },
                                ]}>
                                    <Text style={[
                                        styles.numberText,
                                        { color: storeSection === '' ? colors.background : colors.textSecondary },
                                    ]}>
                                        —
                                    </Text>
                                </View>
                                <Text style={[
                                    styles.noneLabel,
                                    { color: storeSection === '' ? colors.background : colors.textSecondary },
                                ]}>
                                    {t('components.addIngredient.none')}
                                </Text>
                            </TouchableOpacity>

                            {sectionKeys.map((key) => {
                                const isSelected = storeSection === key;
                                return (
                                    <View
                                        key={key}
                                        style={[
                                            styles.sectionRow,
                                            {
                                                backgroundColor: isSelected
                                                    ? colors.primary
                                                    : colors.surface,
                                            },
                                        ]}
                                    >
                                        <TouchableOpacity
                                            style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 }}
                                            onPress={() => setStoreSection(key)}
                                            activeOpacity={0.8}
                                        >
                                            <View style={[
                                                styles.numberBadge,
                                                {
                                                    backgroundColor: isSelected
                                                        ? 'rgba(0,0,0,0.2)'
                                                        : colors.background,
                                                },
                                            ]}>
                                                <Text style={[
                                                    styles.numberText,
                                                    { color: isSelected ? colors.background : colors.textSecondary },
                                                ]}>
                                                    {key}
                                                </Text>
                                            </View>

                                            <TextInput
                                                style={[
                                                    styles.sectionNameInput,
                                                    { color: isSelected ? colors.background : colors.text },
                                                ]}
                                                value={sectionNames[key] || ''}
                                                onChangeText={(val) => handleSectionNameChange(key, val)}
                                                placeholder={t('components.addIngredient.sectionPlaceholder', { num: key })}
                                                placeholderTextColor={
                                                    isSelected ? 'rgba(0,0,0,0.4)' : colors.textSecondary
                                                }
                                                onFocus={() => setStoreSection(key)}
                                            />
                                        </TouchableOpacity>

                                        {/* Delete button — separated to ensure clicks work perfectly */}
                                        <TouchableOpacity
                                            onPress={() => setDeleteSectionKey(key)}
                                            hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                                            style={[styles.deleteBtn, { zIndex: 10 }]}
                                        >
                                            <TrashIcon color={isSelected ? 'rgba(0,0,0,0.5)' : colors.textSecondary} />
                                        </TouchableOpacity>
                                    </View>
                                );
                            })}

                            {/* Add Section Button */}
                            <TouchableOpacity
                                onPress={handleAddSection}
                                style={[styles.addSectionBtn, { borderColor: colors.primary }]}
                                activeOpacity={0.7}
                            >
                                <PlusIcon color={colors.primary} />
                                <Text style={[styles.addSectionText, { color: colors.primary }]}>
                                    {t('components.addIngredient.addSection')}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>

                    {/* Action Buttons */}
                    <View style={styles.footer}>
                        <Button
                            title={isEditing ? t('components.addIngredient.updateIngredient') : t('components.addIngredient.addIngredient')}
                            onPress={handleSave}
                        />
                    </View>
                </View>
            </KeyboardAvoidingView>

            {/* Custom Modal for reliable Web Confirmations */}
            <ConfirmModal
                visible={!!deleteSectionKey}
                title={t('components.addIngredient.deleteSection')}
                message={t('components.addIngredient.deleteSectionMessage', { name: deleteSectionKey ? (sectionNames[deleteSectionKey] || t('components.addIngredient.sectionPlaceholder', { num: deleteSectionKey })) : '' })}
                onConfirm={handleDeleteSection}
                onCancel={() => setDeleteSectionKey(null)}
            />
        </Modal>
    );
};

export default AddIngredientModal;
