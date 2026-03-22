import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    TouchableWithoutFeedback,
    TextInput,
    ScrollView,
    FlatList,
    Alert,
    Platform,
} from 'react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import {
    saveWeekPreset,
    loadAllWeekPresets,
    deleteWeekPreset,
    getWeekMealData,
    saveMealPlanItem,
    deleteMealPlanItem,
    getMealPlanForDate,
    loadAllDishes,
} from '../utils/storage';
import { createLogger } from '../utils/logger';

const logger = createLogger('PresetMenu');

// ── Icons ──

const SaveIcon = ({ color }) => (
    <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <Path d="M19 21H5C3.9 21 3 20.1 3 19V5C3 3.9 3.9 3 5 3H16L21 8V19C21 20.1 20.1 21 19 21Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M17 21V13H7V21M7 3V8H15" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const LoadIcon = ({ color }) => (
    <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <Path d="M21 15V19C21 20.1 20.1 21 19 21H5C3.9 21 3 20.1 3 19V15" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M7 10L12 15L17 10" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M12 15V3" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const PlusCircleIcon = ({ color }) => (
    <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
        <Path d="M12 8V16M8 12H16" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

const TrashIcon = ({ color }) => (
    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <Path d="M3 6H5H21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M19 6V20C19 21.1 18.1 22 17 22H7C5.9 22 5 21.1 5 20V6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M8 6V4C8 2.9 8.9 2 10 2H14C15.1 2 16 2.9 16 4V6" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const BackIcon = ({ color }) => (
    <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <Path d="M19 12H5M12 19L5 12L12 5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const CloseIcon = ({ color }) => (
    <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <Path d="M18 6L6 18M6 6L18 18" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

const FoodIcon = ({ color, size = 28 }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="8" fill={color} opacity={0.3} />
        <Circle cx="12" cy="12" r="5" fill={color} />
    </Svg>
);

// Short day labels
const DAY_LABEL_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const SLOT_KEYS = {
    breakfast: 'breakfast',
    lunch: 'lunch',
    dinner: 'dinner',
};

const getSlotLabel = (slot, t) => {
    if (SLOT_KEYS[slot]) return t(`components.presetMenu.slotLabels.${SLOT_KEYS[slot]}`);
    if (slot.startsWith('snack')) {
        const num = parseInt(slot.replace('snack', '')) || 0;
        return t('components.presetMenu.slotLabels.snack', { num });
    }
    return slot;
};

// ── Pages ──
const PAGE_MENU = 'menu';
const PAGE_SAVE = 'save';
const PAGE_LOAD = 'load';
const PAGE_CREATE = 'create';

/**
 * Modal for managing week presets: save, load, create, and delete meal plan presets.
 * @param {object} props - Component props
 * @param {boolean} props.visible - Whether the modal is visible
 * @param {Function} props.onClose - Callback to close the modal
 * @param {Array} [props.weekDates] - Array of date objects for the current week
 * @param {Function} props.onPresetLoaded - Callback after loading a preset into the week
 * @returns {React.ReactElement} Rendered preset menu modal
 */
const PresetMenuModal = ({
    visible,
    onClose,
    weekDates = [],     // array of { fullDate } for the 7 current days
    onPresetLoaded,     // callback after loading a preset into the week
}) => {
    const { colors } = useTheme();
    const { t } = useTranslation();
    const [page, setPage] = useState(PAGE_MENU);
    const [presetName, setPresetName] = useState('');
    const [presets, setPresets] = useState([]);
    const [loading, setLoading] = useState(false);
    const [dishes, setDishes] = useState([]);

    // Create-from-scratch state
    const [createName, setCreateName] = useState('');
    const [createDays, setCreateDays] = useState({}); // { '0': { breakfast: [dishId], ... }, ... }
    const [createSelectedDay, setCreateSelectedDay] = useState(0);
    const [showSlotPicker, setShowSlotPicker] = useState(null); // slot key or null
    const [createSnackSlots, setCreateSnackSlots] = useState({}); // { '0': ['snack1', 'snack2'], ... }

    // In-modal confirmation/alert state
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [confirmTitle, setConfirmTitle] = useState('');
    const [confirmMessage, setConfirmMessage] = useState('');
    const [confirmCallback, setConfirmCallback] = useState(null); // null = alert (OK only), function = confirm (Cancel/Confirm)
    const [confirmDestructive, setConfirmDestructive] = useState(false);

    // Reset on open/close
    useEffect(() => {
        if (visible) {
            setPage(PAGE_MENU);
            setPresetName('');
            setCreateName('');
            setCreateDays({});
            setCreateSelectedDay(0);
            setCreateSnackSlots({});
            setConfirmVisible(false);
            setConfirmCallback(null);
            loadPresets();
            loadDishes();
        }
    }, [visible]);

    const loadPresets = async () => {
        const data = await loadAllWeekPresets();
        setPresets(data);
    };

    const loadDishes = async () => {
        const data = await loadAllDishes();
        setDishes(data);
    };

    // ── Save current week ──
    const handleSave = async () => {
        if (!presetName.trim()) return;
        setLoading(true);
        try {
            const dates = weekDates.map(d => d.fullDate);
            const days = await getWeekMealData(dates);
            if (Object.keys(days).length === 0) {
                showAlert(t('components.presetMenu.emptyWeekTitle'), t('components.presetMenu.emptyWeekMessage'));
                setLoading(false);
                return;
            }
            await saveWeekPreset({ name: presetName.trim(), days });
            showAlert(t('components.presetMenu.savedTitle'), t('components.presetMenu.savedMessage', { name: presetName.trim() }));
            setPage(PAGE_MENU);
            loadPresets();
        } catch (err) {
            logger.error('Save preset error:', err);
        } finally {
            setLoading(false);
        }
    };

    // ── Load preset ──
    const handleLoad = (preset) => {
        const doLoad = async () => {
            setConfirmVisible(false);
            setLoading(true);
            try {
                // Write preset data into the current week
                for (const [dayIndexStr, slots] of Object.entries(preset.days)) {
                    const dayIndex = parseInt(dayIndexStr);
                    const date = weekDates[dayIndex]?.fullDate;
                    if (!date) continue;

                    // Clear existing meals for this day first
                    const existingPlan = await getMealPlanForDate(date);
                    for (const [slot, meals] of Object.entries(existingPlan)) {
                        const mealsArray = Array.isArray(meals) ? meals : [meals];
                        for (const meal of mealsArray) {
                            if (meal.entryId) {
                                await deleteMealPlanItem(date, slot, meal.entryId);
                            }
                        }
                    }

                    // Add preset meals
                    for (const [slot, dishIds] of Object.entries(slots)) {
                        for (const dishId of dishIds) {
                            await saveMealPlanItem(date, slot, dishId);
                        }
                    }
                }
                onPresetLoaded?.();
                onClose();
            } catch (err) {
                logger.error('Load preset error:', err);
            } finally {
                setLoading(false);
            }
        };

        showConfirm(
            t('components.presetMenu.loadPresetTitle'),
            t('components.presetMenu.loadPresetMessage', { name: preset.name }),
            doLoad,
            false,
        );
    };

    // ── Delete preset ──
    const handleDelete = (preset) => {
        const doDelete = async () => {
            setConfirmVisible(false);
            await deleteWeekPreset(preset.id);
            loadPresets();
        };

        showConfirm(
            t('components.presetMenu.deletePresetTitle'),
            t('components.presetMenu.deletePresetMessage', { name: preset.name }),
            doDelete,
            true,
        );
    };

    // ── Create from scratch ──
    const handleAddDishToCreate = (dishId) => {
        const dayKey = String(createSelectedDay);
        const slotKey = showSlotPicker;
        setCreateDays(prev => {
            const next = { ...prev };
            if (!next[dayKey]) next[dayKey] = {};
            if (!next[dayKey][slotKey]) next[dayKey][slotKey] = [];
            next[dayKey] = { ...next[dayKey], [slotKey]: [...next[dayKey][slotKey], dishId] };
            return next;
        });
        setShowSlotPicker(null);
    };

    const handleRemoveDishFromCreate = (dayIndex, slot, dishIndex) => {
        const dayKey = String(dayIndex);
        setCreateDays(prev => {
            const next = { ...prev };
            if (!next[dayKey]?.[slot]) return prev;
            const arr = [...next[dayKey][slot]];
            arr.splice(dishIndex, 1);
            next[dayKey] = { ...next[dayKey], [slot]: arr };
            if (arr.length === 0) delete next[dayKey][slot];
            if (Object.keys(next[dayKey]).length === 0) delete next[dayKey];
            return next;
        });
    };

    const handleSaveCreated = async () => {
        if (!createName.trim()) return;
        if (Object.keys(createDays).length === 0) {
            showAlert(t('components.presetMenu.emptyPresetTitle'), t('components.presetMenu.emptyPresetMessage'));
            return;
        }
        setLoading(true);
        try {
            await saveWeekPreset({ name: createName.trim(), days: createDays });
            showAlert(t('components.presetMenu.savedTitle'), t('components.presetMenu.createdMessage', { name: createName.trim() }));
            setPage(PAGE_MENU);
            loadPresets();
        } catch (err) {
            logger.error('Create preset error:', err);
        } finally {
            setLoading(false);
        }
    };

    const showAlert = (title, message) => {
        setConfirmTitle(title);
        setConfirmMessage(message);
        setConfirmCallback(null); // null = alert mode (OK button only)
        setConfirmDestructive(false);
        setConfirmVisible(true);
    };

    const showConfirm = (title, message, onConfirm, destructive = false) => {
        setConfirmTitle(title);
        setConfirmMessage(message);
        setConfirmCallback(() => onConfirm); // wrap in arrow to store function ref
        setConfirmDestructive(destructive);
        setConfirmVisible(true);
    };

    const getDishName = (dishId) => {
        const dish = dishes.find(d => d.id === dishId);
        return dish?.name || 'Unknown dish';
    };

    // ── Render functions ──

    const renderMenu = () => (
        <View>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('components.presetMenu.weekPresets')}</Text>

            <TouchableOpacity
                style={[styles.menuItem, { backgroundColor: colors.surface }]}
                onPress={() => setPage(PAGE_SAVE)}
                activeOpacity={0.7}
            >
                <View style={[styles.menuIconWrap, { backgroundColor: colors.primary + '20' }]}>
                    <SaveIcon color={colors.primary} />
                </View>
                <View style={styles.menuTextWrap}>
                    <Text style={[styles.menuItemTitle, { color: colors.text }]}>{t('components.presetMenu.saveCurrentWeek')}</Text>
                    <Text style={[styles.menuItemSub, { color: colors.textSecondary }]}>{t('components.presetMenu.saveCurrentWeekDescription')}</Text>
                </View>
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.menuItem, { backgroundColor: colors.surface }]}
                onPress={() => setPage(PAGE_LOAD)}
                activeOpacity={0.7}
            >
                <View style={[styles.menuIconWrap, { backgroundColor: '#3B82F620' }]}>
                    <LoadIcon color="#3B82F6" />
                </View>
                <View style={styles.menuTextWrap}>
                    <Text style={[styles.menuItemTitle, { color: colors.text }]}>{t('components.presetMenu.loadPreset')}</Text>
                    <Text style={[styles.menuItemSub, { color: colors.textSecondary }]}>
                        {presets.length > 0 ? t('components.presetMenu.presetsSaved', { count: presets.length }) : t('components.presetMenu.noPresetsSavedYet')}
                    </Text>
                </View>
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.menuItem, { backgroundColor: colors.surface }]}
                onPress={() => setPage(PAGE_CREATE)}
                activeOpacity={0.7}
            >
                <View style={[styles.menuIconWrap, { backgroundColor: '#22C55E20' }]}>
                    <PlusCircleIcon color="#22C55E" />
                </View>
                <View style={styles.menuTextWrap}>
                    <Text style={[styles.menuItemTitle, { color: colors.text }]}>{t('components.presetMenu.createNewPreset')}</Text>
                    <Text style={[styles.menuItemSub, { color: colors.textSecondary }]}>{t('components.presetMenu.createNewPresetDescription')}</Text>
                </View>
            </TouchableOpacity>
        </View>
    );

    const renderSave = () => (
        <View>
            <View style={styles.pageHeader}>
                <TouchableOpacity onPress={() => setPage(PAGE_MENU)} style={styles.backButton}>
                    <BackIcon color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.modalTitle, { color: colors.text, flex: 1 }]}>{t('components.presetMenu.saveCurrentWeek')}</Text>
            </View>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {t('components.presetMenu.savePresetSubtitle')}
            </Text>
            <TextInput
                style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.primary + '40' }]}
                value={presetName}
                onChangeText={setPresetName}
                placeholder={t('components.presetMenu.presetNamePlaceholder')}
                placeholderTextColor={colors.textMuted}
                autoFocus
            />
            <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: presetName.trim() && !loading ? 1 : 0.5 }]}
                onPress={handleSave}
                disabled={!presetName.trim() || loading}
                activeOpacity={0.8}
            >
                <SaveIcon color="#0F0F0F" />
                <Text style={styles.primaryButtonText}>{loading ? t('components.presetMenu.saving') : t('components.presetMenu.savePreset')}</Text>
            </TouchableOpacity>
        </View>
    );

    const renderLoad = () => (
        <View style={{ maxHeight: 500 }}>
            <View style={styles.pageHeader}>
                <TouchableOpacity onPress={() => setPage(PAGE_MENU)} style={styles.backButton}>
                    <BackIcon color={colors.text} />
                </TouchableOpacity>
                <Text style={[styles.modalTitle, { color: colors.text, flex: 1 }]}>{t('components.presetMenu.loadPreset')}</Text>
            </View>
            {presets.length === 0 ? (
                <View style={styles.emptyState}>
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                        {t('components.presetMenu.noPresetsSavedLong')}
                    </Text>
                </View>
            ) : (
                <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                    {presets.map(preset => {
                        const dayCount = Object.keys(preset.days).length;
                        const totalDishes = Object.values(preset.days).reduce(
                            (sum, slots) => sum + Object.values(slots).reduce(
                                (s, ids) => s + ids.length, 0,
                            ), 0,
                        );
                        return (
                            <View key={preset.id} style={[styles.presetCard, { backgroundColor: colors.surface }]}>
                                <TouchableOpacity
                                    style={styles.presetInfo}
                                    onPress={() => handleLoad(preset)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[styles.presetName, { color: colors.text }]}>{preset.name}</Text>
                                    <Text style={[styles.presetMeta, { color: colors.textSecondary }]}>
                                        {t('components.presetMenu.presetMeta', { days: dayCount, dishes: totalDishes })}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.deleteBtn}
                                    onPress={() => handleDelete(preset)}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                >
                                    <TrashIcon color={colors.textMuted} />
                                </TouchableOpacity>
                            </View>
                        );
                    })}
                </ScrollView>
            )}
        </View>
    );

    // ── Snack management for create preset ──
    const handleAddSnackToCreate = () => {
        const dayKey = String(createSelectedDay);
        const currentSnacks = createSnackSlots[dayKey] || [];
        const maxNum = currentSnacks.reduce((max, key) => {
            const num = parseInt(key.replace('snack', '')) || 0;
            return Math.max(max, num);
        }, 0);
        const newKey = `snack${maxNum + 1}`;
        setCreateSnackSlots(prev => ({
            ...prev,
            [dayKey]: [...(prev[dayKey] || []), newKey],
        }));
    };

    const handleRemoveSnackFromCreate = (snackKey) => {
        const dayKey = String(createSelectedDay);
        // Remove the snack slot
        setCreateSnackSlots(prev => ({
            ...prev,
            [dayKey]: (prev[dayKey] || []).filter(k => k !== snackKey),
        }));
        // Also remove any dishes assigned to that snack
        setCreateDays(prev => {
            const next = { ...prev };
            if (next[dayKey]?.[snackKey]) {
                delete next[dayKey][snackKey];
                if (Object.keys(next[dayKey]).length === 0) delete next[dayKey];
            }
            return next;
        });
    };

    const renderCreate = () => {
        const dayKey = String(createSelectedDay);
        const daySlots = createDays[dayKey] || {};
        const allSlots = ['breakfast', 'lunch', 'dinner'];
        // Get snack slots from both the tracking state and any existing data
        const snacksFromState = createSnackSlots[dayKey] || [];
        const snacksFromData = Object.keys(daySlots).filter(k => k.startsWith('snack')).sort();
        const snackSlots = [...new Set([...snacksFromState, ...snacksFromData])].sort((a, b) => {
            const numA = parseInt(a.replace('snack', '')) || 0;
            const numB = parseInt(b.replace('snack', '')) || 0;
            return numA - numB;
        });
        const displaySlots = [...allSlots, ...snackSlots];

        return (
            <View style={{ maxHeight: 550 }}>
                <View style={styles.pageHeader}>
                    <TouchableOpacity onPress={() => { setPage(PAGE_MENU); setShowSlotPicker(null); }} style={styles.backButton}>
                        <BackIcon color={colors.text} />
                    </TouchableOpacity>
                    <Text style={[styles.modalTitle, { color: colors.text, flex: 1 }]}>{t('components.presetMenu.createPreset')}</Text>
                </View>
                <TextInput
                    style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.primary + '40', marginBottom: 12 }]}
                    value={createName}
                    onChangeText={setCreateName}
                    placeholder={t('components.presetMenu.presetName')}
                    placeholderTextColor={colors.textMuted}
                />

                {/* Day tabs */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dayTabsRow}>
                    {DAY_LABEL_KEYS.map((dayKey, idx) => {
                        const isActive = createSelectedDay === idx;
                        const hasMeals = !!createDays[String(idx)];
                        return (
                            <TouchableOpacity
                                key={idx}
                                style={[
                                    styles.dayTab,
                                    { borderColor: isActive ? colors.primary : 'transparent', backgroundColor: isActive ? colors.surface : 'transparent' },
                                ]}
                                onPress={() => { setCreateSelectedDay(idx); setShowSlotPicker(null); }}
                            >
                                <Text style={[styles.dayTabText, { color: isActive ? colors.primary : colors.textSecondary }]}>{t(`components.presetMenu.dayLabels.${dayKey}`)}</Text>
                                {hasMeals && <View style={[styles.dayDot, { backgroundColor: colors.primary }]} />}
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                {/* Slots for selected day */}
                <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
                    {displaySlots.map(slot => {
                        const slotDishes = daySlots[slot] || [];
                        const label = getSlotLabel(slot, t);
                        const isSnack = slot.startsWith('snack');
                        return (
                            <View key={slot} style={styles.createSlot}>
                                <View style={styles.slotHeader}>
                                    <Text style={[styles.slotLabel, { color: colors.textSecondary }]}>{label.toUpperCase()}</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        {isSnack && (
                                            <TouchableOpacity
                                                style={[styles.slotAddBtn, { backgroundColor: '#EF444420' }]}
                                                onPress={() => handleRemoveSnackFromCreate(slot)}
                                            >
                                                <TrashIcon color="#EF4444" />
                                            </TouchableOpacity>
                                        )}
                                        <TouchableOpacity
                                            style={[styles.slotAddBtn, { backgroundColor: colors.primary + '20' }]}
                                            onPress={() => setShowSlotPicker(showSlotPicker === slot ? null : slot)}
                                        >
                                            <Text style={[styles.slotAddText, { color: colors.primary }]}>{t('components.presetMenu.addButton')}</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                                {slotDishes.map((dishId, dishIdx) => (
                                    <View key={`${dishId}-${dishIdx}`} style={[styles.createDishItem, { backgroundColor: colors.surface }]}>
                                        <FoodIcon color={colors.primary} size={20} />
                                        <Text style={[styles.createDishName, { color: colors.text }]} numberOfLines={1}>{getDishName(dishId)}</Text>
                                        <TouchableOpacity onPress={() => handleRemoveDishFromCreate(createSelectedDay, slot, dishIdx)} style={{ padding: 4 }}>
                                            <CloseIcon color={colors.textMuted} />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                                {slotDishes.length === 0 && (
                                    <Text style={[styles.emptySlot, { color: colors.textMuted }]}>{t('components.presetMenu.noDishes')}</Text>
                                )}

                                {/* Inline dish picker */}
                                {showSlotPicker === slot && (
                                    <View style={[styles.dishPickerInline, { backgroundColor: colors.surface, borderColor: colors.primary + '30' }]}>
                                        {dishes.length === 0 ? (
                                            <Text style={[styles.emptySlot, { color: colors.textSecondary }]}>{t('components.presetMenu.noDishesAvailable')}</Text>
                                        ) : (
                                            dishes.map(dish => (
                                                <TouchableOpacity
                                                    key={dish.id}
                                                    style={[styles.dishPickerRow, { borderBottomColor: colors.background }]}
                                                    onPress={() => handleAddDishToCreate(dish.id)}
                                                >
                                                    <FoodIcon color={colors.primary} size={20} />
                                                    <View style={{ flex: 1, marginLeft: 8 }}>
                                                        <Text style={[styles.dishPickerName, { color: colors.text }]}>{dish.name}</Text>
                                                        <Text style={[styles.dishPickerMeta, { color: colors.textSecondary }]}>
                                                            {t('components.presetMenu.kcal', { calories: Math.round(dish.totalCalories) })}
                                                        </Text>
                                                    </View>
                                                </TouchableOpacity>
                                            ))
                                        )}
                                    </View>
                                )}
                            </View>
                        );
                    })}

                    {/* Add Snack button */}
                    <TouchableOpacity
                        style={[styles.addSnackBtn, { borderColor: colors.primary + '40' }]}
                        onPress={handleAddSnackToCreate}
                        activeOpacity={0.7}
                    >
                        <Text style={[styles.addSnackText, { color: colors.primary }]}>{t('components.presetMenu.addSnack')}</Text>
                    </TouchableOpacity>
                </ScrollView>

                <TouchableOpacity
                    style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: createName.trim() && !loading ? 1 : 0.5, marginTop: 12 }]}
                    onPress={handleSaveCreated}
                    disabled={!createName.trim() || loading}
                    activeOpacity={0.8}
                >
                    <SaveIcon color="#0F0F0F" />
                    <Text style={styles.primaryButtonText}>{loading ? t('components.presetMenu.saving') : t('components.presetMenu.savePreset')}</Text>
                </TouchableOpacity>
            </View>
        );
    };

    // ── Confirmation / Alert overlay (rendered inside the modal) ──
    const renderConfirmOverlay = () => {
        if (!confirmVisible) return null;
        const isAlert = confirmCallback === null;
        return (
            <View style={styles.confirmOverlay}>
                <View style={[styles.confirmBox, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.confirmTitle, { color: colors.text }]}>{confirmTitle}</Text>
                    <Text style={[styles.confirmMessage, { color: colors.textSecondary }]}>{confirmMessage}</Text>
                    <View style={styles.confirmButtons}>
                        {isAlert ? (
                            <TouchableOpacity
                                style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
                                onPress={() => setConfirmVisible(false)}
                            >
                                <Text style={styles.confirmBtnText}>{t('common.ok')}</Text>
                            </TouchableOpacity>
                        ) : (
                            <>
                                <TouchableOpacity
                                    style={[styles.confirmBtn, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.textMuted + '40' }]}
                                    onPress={() => setConfirmVisible(false)}
                                >
                                    <Text style={[styles.confirmBtnText, { color: colors.text }]}>{t('common.cancel')}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.confirmBtn, { backgroundColor: confirmDestructive ? '#EF4444' : colors.primary }]}
                                    onPress={() => confirmCallback?.()}
                                >
                                    <Text style={styles.confirmBtnText}>
                                        {confirmDestructive ? t('common.delete') : t('common.confirm')}
                                    </Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>
            </View>
        );
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback onPress={() => { }}>
                        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
                            {/* Close button */}
                            <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <CloseIcon color={colors.textMuted} />
                            </TouchableOpacity>

                            {page === PAGE_MENU && renderMenu()}
                            {page === PAGE_SAVE && renderSave()}
                            {page === PAGE_LOAD && renderLoad()}
                            {page === PAGE_CREATE && renderCreate()}

                            {/* Confirmation overlay */}
                            {renderConfirmOverlay()}
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

// ── Styles ──

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    modalContainer: {
        width: '100%',
        maxWidth: 420,
        borderRadius: 20,
        padding: 20,
        paddingTop: 44,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    closeBtn: {
        position: 'absolute',
        top: 14,
        right: 14,
        zIndex: 10,
        padding: 4,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 16,
    },
    subtitle: {
        fontSize: 14,
        marginBottom: 16,
        lineHeight: 20,
    },
    pageHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    backButton: {
        padding: 4,
    },

    // Menu items
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 14,
        marginBottom: 10,
        gap: 14,
    },
    menuIconWrap: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuTextWrap: { flex: 1 },
    menuItemTitle: { fontSize: 15, fontWeight: '600' },
    menuItemSub: { fontSize: 12, marginTop: 2 },

    // Input
    input: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        marginBottom: 16,
    },

    // Primary button
    primaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
        borderRadius: 12,
        gap: 8,
    },
    primaryButtonText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#0F0F0F',
    },

    // Preset cards
    presetCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 12,
        marginBottom: 8,
    },
    presetInfo: { flex: 1 },
    presetName: { fontSize: 15, fontWeight: '600' },
    presetMeta: { fontSize: 12, marginTop: 2 },
    deleteBtn: { padding: 8 },

    // Empty state
    emptyState: {
        paddingVertical: 40,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 22,
    },

    // Create preset
    dayTabsRow: {
        marginBottom: 12,
        flexGrow: 0,
    },
    dayTab: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1.5,
        marginRight: 6,
        alignItems: 'center',
    },
    dayTabText: { fontSize: 13, fontWeight: '600' },
    dayDot: {
        width: 5,
        height: 5,
        borderRadius: 3,
        marginTop: 3,
    },
    createSlot: {
        marginBottom: 14,
    },
    slotHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    slotLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
    slotAddBtn: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    slotAddText: { fontSize: 12, fontWeight: '600' },
    createDishItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderRadius: 10,
        marginBottom: 4,
        gap: 8,
    },
    createDishName: { flex: 1, fontSize: 14, fontWeight: '500' },
    emptySlot: { fontSize: 12, fontStyle: 'italic', paddingVertical: 6 },

    // Inline dish picker
    dishPickerInline: {
        borderWidth: 1,
        borderRadius: 12,
        marginTop: 6,
        maxHeight: 180,
        overflow: 'hidden',
    },
    dishPickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderBottomWidth: 1,
    },
    dishPickerName: { fontSize: 14, fontWeight: '500' },
    dishPickerMeta: { fontSize: 12 },

    // Add snack button
    addSnackBtn: {
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderRadius: 12,
        paddingVertical: 10,
        alignItems: 'center',
        marginTop: 4,
        marginBottom: 8,
    },
    addSnackText: { fontSize: 13, fontWeight: '600' },

    // Confirmation overlay
    confirmOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        zIndex: 100,
    },
    confirmBox: {
        width: '100%',
        maxWidth: 320,
        borderRadius: 16,
        padding: 24,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    confirmTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
    confirmMessage: { fontSize: 14, lineHeight: 20, marginBottom: 20 },
    confirmButtons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
    },
    confirmBtn: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 10,
        minWidth: 80,
        alignItems: 'center',
    },
    confirmBtnText: { fontSize: 14, fontWeight: '600', color: '#0F0F0F' },
});

export default PresetMenuModal;
