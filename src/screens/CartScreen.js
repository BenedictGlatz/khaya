import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    StatusBar,
    ScrollView,
    TouchableOpacity,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { useTranslation } from 'react-i18next';
import BottomNav from '../components/BottomNav';
import ConfirmModal from '../components/ConfirmModal';
import {
    loadAllIngredients,
    loadAllDishes,
    getRawMealPlansForRange,
    bulkUpdateIngredientStock,
    loadSectionNames,
} from '../utils/storage';
import { createLogger } from '../utils/logger';

const logger = createLogger('CartScreen');

// ────────────────────── Icons ──────────────────────

const CheckIcon = ({ color }) => (
    <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <Path d="M20 6L9 17L4 12" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const CartBagIcon = ({ color }) => (
    <Svg width="48" height="48" viewBox="0 0 24 24" fill="none">
        <Path d="M6 2L3 6V20C3 21.1 3.9 22 5 22H19C20.1 22 21 21.1 21 20V6L18 2H6Z" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M3 6H21" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M16 10C16 12.2 14.2 14 12 14C9.8 14 8 12.2 8 10" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
);

const PackageIcon = ({ color }) => (
    <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="3" width="18" height="18" rx="3" stroke={color} strokeWidth="2" />
        <Path d="M3 9H21M9 3V21" stroke={color} strokeWidth="2" />
    </Svg>
);

// ────────────────────── Date helpers ──────────────────────

const formatDateISO = (date) => date.toISOString().split('T')[0];

const getNext7Days = () => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() + i);
        dates.push(formatDateISO(d));
    }
    return dates;
};

const formatDateRange = (dates) => {
    if (dates.length === 0) return '';
    const fmt = (iso) => {
        const [, m, d] = iso.split('-');
        return `${parseInt(d)}.${parseInt(m)}.`;
    };
    return `${fmt(dates[0])} – ${fmt(dates[dates.length - 1])}`;
};

// ────────────────────── Component ──────────────────────

/**
 * Shopping cart screen with ingredient aggregation grouped by store section.
 * @param {object} props - Component props
 * @param {object} props.navigation - React Navigation navigation object
 * @returns {React.ReactElement} Rendered cart screen
 */
const CartScreen = ({ navigation }) => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslation();

    const [shoppingItems, setShoppingItems] = useState([]);   // aggregated items
    const [sectionNames, setSectionNames] = useState({});
    const [checkedIds, setCheckedIds] = useState(new Set());   // ingredient ids checked
    const [dateRange, setDateRange] = useState('');
    const [loading, setLoading] = useState(true);
    const [confirmVisible, setConfirmVisible] = useState(false);

    // ── Load & aggregate ──

    const loadCart = useCallback(async () => {
        setLoading(true);
        try {
            const dates = getNext7Days();
            setDateRange(formatDateRange(dates));

            const startDate = dates[0];
            const endDate = dates[dates.length - 1];

            // 1. Fetch all data in parallel
            const [dishIds, allDishes, allIngredients, secNames] = await Promise.all([
                getRawMealPlansForRange(startDate, endDate),
                loadAllDishes(),
                loadAllIngredients(),
                loadSectionNames(),
            ]);
            setSectionNames(secNames);

            // 2. Build ingredient-gram map
            const gramMap = {}; // ingredientId → totalGrams

            for (const dishId of dishIds) {
                const dish = allDishes.find(d => d.id === dishId);
                if (!dish || !dish.ingredients) continue;
                for (const { ingredientId, grams } of dish.ingredients) {
                    gramMap[ingredientId] = (gramMap[ingredientId] || 0) + grams;
                }
            }

            // 3. Build shopping items
            const items = [];
            for (const [idStr, totalGrams] of Object.entries(gramMap)) {
                const id = Number(idStr);
                const ing = allIngredients.find(i => i.id === id);
                if (!ing) continue;

                const neededGrams = Math.max(0, totalGrams - (ing.gramsInStock || 0));
                const packagesToBuy = neededGrams > 0
                    ? Math.ceil(neededGrams / ing.gramsPerPackage)
                    : 0;
                const estimatedCost = packagesToBuy * (ing.pricePerPackage || 0);

                items.push({
                    id: ing.id,
                    name: ing.name,
                    totalGrams,
                    gramsInStock: ing.gramsInStock || 0,
                    neededGrams,
                    gramsPerPackage: ing.gramsPerPackage,
                    packagesToBuy,
                    estimatedCost,
                    storeSection: ing.storeSection || null,
                    pricePerPackage: ing.pricePerPackage || 0,
                });
            }

            setShoppingItems(items);
            setCheckedIds(new Set());
        } catch (err) {
            logger.error('Cart load error:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadCart();
        }, [loadCart]),
    );

    // ── Group by section ──

    const groupedSections = (() => {
        const sectionMap = {};  // sectionKey → items[]
        const unsectioned = [];

        for (const item of shoppingItems) {
            if (item.storeSection) {
                if (!sectionMap[item.storeSection]) sectionMap[item.storeSection] = [];
                sectionMap[item.storeSection].push(item);
            } else {
                unsectioned.push(item);
            }
        }

        // Sort section keys numerically
        const sortedKeys = Object.keys(sectionMap).sort((a, b) => Number(a) - Number(b));

        const groups = sortedKeys.map(key => ({
            key,
            title: sectionNames[key] || t('cart.section', { num: key }),
            items: sectionMap[key],
        }));

        if (unsectioned.length > 0) {
            groups.push({ key: 'other', title: t('cart.other'), items: unsectioned });
        }

        return groups;
    })();

    // ── Interactions ──

    const toggleCheck = (id) => {
        setCheckedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    };

    const buyableItems = shoppingItems.filter(i => i.packagesToBuy > 0);
    const allBuyableChecked = buyableItems.length > 0 && buyableItems.every(i => checkedIds.has(i.id));

    const toggleSelectAll = () => {
        if (allBuyableChecked) {
            setCheckedIds(new Set());
        } else {
            setCheckedIds(new Set(buyableItems.map(i => i.id)));
        }
    };

    const checkedItemsToBuy = shoppingItems.filter(
        i => checkedIds.has(i.id) && i.packagesToBuy > 0,
    );

    const totalEstimatedCost = checkedItemsToBuy.reduce((sum, i) => sum + i.estimatedCost, 0);

    const handleConfirmPurchase = async () => {
        setConfirmVisible(false);

        const updates = checkedItemsToBuy.map(item => ({
            id: item.id,
            gramsInStock: item.gramsInStock + item.packagesToBuy * item.gramsPerPackage,
        }));

        const ok = await bulkUpdateIngredientStock(updates);
        if (ok) {
            await loadCart(); // refresh
        } else {
            Alert.alert(t('common.error'), t('cart.stockUpdateError'));
        }
    };

    // ── Navigation ──

    const handleTabPress = (tabId) => {
        switch (tabId) {
            case 'planner': navigation.navigate('Diet'); break;
            case 'home': navigation.navigate('Dashboard'); break;
            case 'dishes': navigation.navigate('Dishes'); break;
            case 'ingredients': navigation.navigate('Ingredients'); break;
        }
    };

    // ── Render helpers ──

    const renderItem = (item) => {
        const isChecked = checkedIds.has(item.id);
        const noBuyNeeded = item.packagesToBuy === 0;

        return (
            <TouchableOpacity
                key={item.id}
                style={[
                    styles.itemCard,
                    { backgroundColor: colors.surface },
                    isChecked && { opacity: 0.55 },
                    noBuyNeeded && { opacity: 0.4 },
                ]}
                onPress={() => !noBuyNeeded && toggleCheck(item.id)}
                activeOpacity={0.7}
                disabled={noBuyNeeded}
            >
                {/* Checkbox */}
                <View style={[
                    styles.checkbox,
                    {
                        borderColor: noBuyNeeded ? colors.success : (isChecked ? colors.primary : colors.textMuted),
                        backgroundColor: isChecked ? colors.primary : (noBuyNeeded ? colors.success + '30' : 'transparent'),
                    },
                ]}>
                    {(isChecked || noBuyNeeded) && (
                        <CheckIcon color={noBuyNeeded ? colors.success : '#0F0F0F'} />
                    )}
                </View>

                {/* Info */}
                <View style={styles.itemInfo}>
                    <Text
                        style={[
                            styles.itemName,
                            { color: colors.text },
                            isChecked && styles.strikethrough,
                        ]}
                        numberOfLines={1}
                    >
                        {item.name}
                    </Text>
                    <View style={styles.itemDetails}>
                        <Text style={[styles.itemDetailText, { color: colors.textSecondary }]}>
                            {t('cart.need', { grams: Math.round(item.totalGrams) })}
                        </Text>
                        {item.gramsInStock > 0 && (
                            <Text style={[styles.itemDetailText, { color: colors.success }]}>
                                {' '}({t('cart.inStock', { grams: Math.round(item.gramsInStock) })})
                            </Text>
                        )}
                    </View>
                </View>

                {/* Package info */}
                <View style={styles.packageInfo}>
                    {noBuyNeeded ? (
                        <Text style={[styles.inStockLabel, { color: colors.success }]}>
                            {t('cart.inStockLabel')}
                        </Text>
                    ) : (
                        <>
                            <View style={styles.packageRow}>
                                <PackageIcon color={colors.primary} />
                                <Text style={[styles.packageCount, { color: colors.text }]}>
                                    {item.packagesToBuy}× {item.gramsPerPackage}g
                                </Text>
                            </View>
                            <Text style={[styles.itemPrice, { color: colors.primary }]}>
                                €{item.estimatedCost.toFixed(2)}
                            </Text>
                        </>
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    const renderSection = (group) => (
        <View key={group.key} style={styles.sectionGroup}>
            <View style={styles.sectionHeaderRow}>
                <View style={[styles.sectionBadge, { backgroundColor: colors.primary + '20' }]}>
                    {group.key !== 'other' && (
                        <Text style={[styles.sectionBadgeNum, { color: colors.primary }]}>
                            {group.key}.
                        </Text>
                    )}
                    <Text style={[styles.sectionTitle, { color: colors.text }]} numberOfLines={1}>
                        {group.title}
                    </Text>
                </View>
                <View style={[styles.sectionLine, { backgroundColor: colors.surfaceLight }]} />
            </View>
            {group.items.map(renderItem)}
        </View>
    );

    // ── Empty state ──

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <CartBagIcon color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {t('cart.nothingToBuy')}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                {t('cart.nothingToBuySubtitle')}
            </Text>
        </View>
    );

    // ── Main render ──

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar
                barStyle={isDarkMode ? 'light-content' : 'dark-content'}
                backgroundColor={colors.background}
            />

            {/* Header */}
            <View style={styles.header}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>{t('cart.shoppingCart')}</Text>
                {dateRange ? (
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                        {dateRange}
                    </Text>
                ) : null}
            </View>

            {/* Content */}
            {loading ? (
                <View style={styles.emptyContainer}>
                    <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>{t('common.loading')}</Text>
                </View>
            ) : shoppingItems.length === 0 ? (
                renderEmpty()
            ) : (
                <>
                    <ScrollView
                        style={styles.scrollView}
                        contentContainerStyle={[styles.scrollContent, { paddingBottom: checkedItemsToBuy.length > 0 ? 16 : 80 }]}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Summary bar */}
                        <View style={[styles.summaryBar, { backgroundColor: colors.surface }]}>
                            <View style={styles.summaryTop}>
                                <View>
                                    <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                                        {t('cart.itemsToBuy')}
                                    </Text>
                                    <Text style={[styles.summaryValue, { color: colors.text }]}>
                                        {t('cart.selected', { count: buyableItems.length })}
                                    </Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                                        {t('cart.alreadyInStock')}
                                    </Text>
                                    <Text style={[styles.summaryValue, { color: colors.success }]}>
                                        {t('cart.selected', { count: shoppingItems.filter(i => i.packagesToBuy === 0).length })}
                                    </Text>
                                </View>
                            </View>
                            {buyableItems.length > 0 && (
                                <TouchableOpacity
                                    style={[
                                        styles.selectAllButton,
                                        {
                                            backgroundColor: allBuyableChecked
                                                ? colors.primary + '18'
                                                : colors.primary + '18',
                                            borderColor: colors.primary + '40',
                                        },
                                    ]}
                                    onPress={toggleSelectAll}
                                    activeOpacity={0.7}
                                >
                                    <View style={[
                                        styles.selectAllCheckbox,
                                        {
                                            borderColor: allBuyableChecked ? colors.primary : colors.textMuted,
                                            backgroundColor: allBuyableChecked ? colors.primary : 'transparent',
                                        },
                                    ]}>
                                        {allBuyableChecked && <CheckIcon color="#0F0F0F" />}
                                    </View>
                                    <Text style={[styles.selectAllText, { color: colors.text }]}>
                                        {allBuyableChecked ? t('cart.deselectAll') : t('cart.selectAll')}
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Sections */}
                        {groupedSections.map(renderSection)}

                    </ScrollView>

                    {/* Confirm Purchase footer */}
                    {checkedItemsToBuy.length > 0 && (
                        <View style={[styles.footer, { backgroundColor: colors.background }]}>
                            <View style={styles.footerInfo}>
                                <Text style={[styles.footerLabel, { color: colors.textSecondary }]}>
                                    {t('cart.selected', { count: checkedItemsToBuy.length })}
                                </Text>
                                <Text style={[styles.footerTotal, { color: colors.text }]}>
                                    {t('cart.total', { amount: totalEstimatedCost.toFixed(2) })}
                                </Text>
                            </View>
                            <TouchableOpacity
                                style={[styles.confirmButton, { backgroundColor: colors.primary }]}
                                onPress={() => setConfirmVisible(true)}
                                activeOpacity={0.8}
                            >
                                <CheckIcon color="#0F0F0F" />
                                <Text style={styles.confirmButtonText}>{t('cart.confirmPurchase')}</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </>
            )}

            {/* Confirm Modal */}
            <ConfirmModal
                visible={confirmVisible}
                title={t('cart.confirmPurchaseTitle')}
                message={t('cart.confirmPurchaseMessage', { count: checkedItemsToBuy.length })}
                onConfirm={handleConfirmPurchase}
                onCancel={() => setConfirmVisible(false)}
            />

            {/* Bottom Navigation */}
            <BottomNav activeTab="cart" onTabPress={handleTabPress} />
        </SafeAreaView>
    );
};

// ────────────────────── Styles ──────────────────────

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 8,
    },
    headerTitle: { fontSize: 20, fontWeight: '600' },
    headerSubtitle: { fontSize: 13, marginTop: 2 },

    scrollView: { flex: 1 },
    scrollContent: { paddingHorizontal: 16, paddingTop: 8 },

    // Summary bar
    summaryBar: {
        padding: 16,
        borderRadius: 14,
        marginBottom: 16,
    },
    summaryTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    summaryLabel: { fontSize: 12, marginBottom: 2 },
    summaryValue: { fontSize: 18, fontWeight: '700' },
    selectAllButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 14,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        gap: 8,
    },
    selectAllCheckbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },
    selectAllText: {
        fontSize: 14,
        fontWeight: '600',
    },

    // Section group
    sectionGroup: { marginBottom: 20 },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        gap: 10,
    },
    sectionBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 20,
        gap: 6,
    },
    sectionBadgeNum: { fontSize: 13, fontWeight: '800' },
    sectionTitle: { fontSize: 14, fontWeight: '600' },
    sectionLine: { flex: 1, height: 1 },

    // Item card
    itemCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 12,
        marginBottom: 8,
        gap: 12,
    },

    // Checkbox
    checkbox: {
        width: 26,
        height: 26,
        borderRadius: 8,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },

    // Item info
    itemInfo: { flex: 1 },
    itemName: { fontSize: 15, fontWeight: '600' },
    strikethrough: { textDecorationLine: 'line-through' },
    itemDetails: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 2 },
    itemDetailText: { fontSize: 12 },

    // Package info
    packageInfo: { alignItems: 'flex-end', minWidth: 90 },
    packageRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    packageCount: { fontSize: 13, fontWeight: '600' },
    itemPrice: { fontSize: 14, fontWeight: '700', marginTop: 2 },
    inStockLabel: { fontSize: 13, fontWeight: '600' },

    // Empty state
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyTitle: { fontSize: 20, fontWeight: '600', marginTop: 16, marginBottom: 8 },
    emptySubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },

    // Footer
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.06)',
    },
    footerInfo: {},
    footerLabel: { fontSize: 12 },
    footerTotal: { fontSize: 16, fontWeight: '700' },
    confirmButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 12,
        gap: 8,
    },
    confirmButtonText: { fontSize: 15, fontWeight: '700', color: '#0F0F0F' },
});

export default CartScreen;
