import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import type { ShoppingItem } from '@core/calculations';
import { PackageIcon } from '../CartIcons';
import Card from '@shared/Card';
import CheckCircle from '@shared/CheckCircle';
import { TEXT } from '@theme/typography';
import strings from './CartItemRow.i18n';

// Faded look of a ticked row, and the stronger fade of a row the stock already covers.
const CHECKED_OPACITY = 0.55;
const IN_STOCK_OPACITY = 0.45;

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

    // The whole row is the checkbox; the circle only shows its state. A row the
    // stock covers shows a tick too, faded, and cannot be tapped.
    const content = (
        <>
            <CheckCircle checked={checked || coveredByStock} size="small" />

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
        </>
    );

    let fade = null;
    if (checked) fade = styles.checked;
    if (coveredByStock) fade = styles.inStock;

    return (
        <Card
            compact
            style={[styles.row, fade]}
            onPress={coveredByStock ? undefined : () => onToggle(item.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: checked || coveredByStock, disabled: coveredByStock }}
            testID={`cart-item-${item.id}`}
        >
            {content}
        </Card>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    checked: { opacity: CHECKED_OPACITY },
    inStock: { opacity: IN_STOCK_OPACITY },

    // Item info
    itemInfo: { flex: 1 },
    itemName: { ...TEXT.link },
    strikethrough: { textDecorationLine: 'line-through' },
    itemDetails: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 2 },
    itemDetailText: { ...TEXT.label },

    // Package info
    packageInfo: { alignItems: 'flex-end', minWidth: 90 },
    packageRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    packageCount: { ...TEXT.label },
    itemPrice: { ...TEXT.link, marginTop: 2 },
    inStockLabel: { ...TEXT.label },
});

export default CartItemRow;
