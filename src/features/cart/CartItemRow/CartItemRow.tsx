import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import type { ShoppingItem } from '@core/calculations';
import { PackageIcon } from '../CartIcons';
import { CheckIcon } from '@shared/icons';
import strings from './CartItemRow.i18n';

// Faded look of a ticked row, and the stronger fade of a row the stock already covers.
const CHECKED_OPACITY = 0.55;
const IN_STOCK_OPACITY = 0.4;

/** Props of {@link CartItemRow}. */
export interface CartItemRowProps {
    item: ShoppingItem;
    checked: boolean;
    /** Called when the row is tapped; rows the stock covers cannot be tapped. */
    onToggle: (id: number) => void;
}

/**
 * One ingredient on the shopping list: a checkbox, how much the plan needs and
 * how much is in stock, and the packages to buy with their price.
 * @param props - Component props, see {@link CartItemRowProps}
 * @returns The row
 */
const CartItemRow = ({ item, checked, onToggle }: CartItemRowProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const coveredByStock = item.packagesToBuy === 0;

    // A covered row shows a green tick; a ticked row a filled primary box.
    let checkboxBorder = colors.textMuted;
    let checkboxFill = 'transparent';
    if (coveredByStock) {
        checkboxBorder = colors.success;
        checkboxFill = colors.success + '30';
    }
    if (checked) {
        checkboxBorder = colors.primary;
        checkboxFill = colors.primary;
    }

    return (
        <TouchableOpacity
            style={[
                styles.itemCard,
                { backgroundColor: colors.surface },
                checked && { opacity: CHECKED_OPACITY },
                coveredByStock && { opacity: IN_STOCK_OPACITY },
            ]}
            onPress={() => onToggle(item.id)}
            activeOpacity={0.7}
            disabled={coveredByStock}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: checked || coveredByStock, disabled: coveredByStock }}
            testID={`cart-item-${item.id}`}
        >
            <View style={[styles.checkbox, { borderColor: checkboxBorder, backgroundColor: checkboxFill }]}>
                {checked || coveredByStock ? (
                    <CheckIcon color={coveredByStock ? colors.success : colors.onPrimary} size={18} strokeWidth={2.5} />
                ) : null}
            </View>

            <View style={styles.itemInfo}>
                <Text
                    style={[styles.itemName, { color: colors.text }, checked && styles.strikethrough]}
                    numberOfLines={1}
                >
                    {item.name}
                </Text>
                <View style={styles.itemDetails}>
                    <Text style={[styles.itemDetailText, { color: colors.textSecondary }]}>
                        {t('need', { grams: Math.round(item.totalGrams) })}
                    </Text>
                    {item.gramsInStock > 0 ? (
                        <Text style={[styles.itemDetailText, { color: colors.success }]}>
                            {' '}({t('inStock', { grams: Math.round(item.gramsInStock) })})
                        </Text>
                    ) : null}
                </View>
            </View>

            <View style={styles.packageInfo}>
                {coveredByStock ? (
                    <Text style={[styles.inStockLabel, { color: colors.success }]}>
                        {t('inStockLabel')}
                    </Text>
                ) : (
                    <>
                        <View style={styles.packageRow}>
                            <PackageIcon color={colors.primaryText} />
                            <Text style={[styles.packageCount, { color: colors.text }]}>
                                {item.packagesToBuy}× {item.gramsPerPackage}g
                            </Text>
                        </View>
                        <Text style={[styles.itemPrice, { color: colors.primaryText }]}>
                            €{item.estimatedCost.toFixed(2)}
                        </Text>
                    </>
                )}
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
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
});

export default CartItemRow;
