/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { formatGrams } from '@core/utils/amounts';
import { useTranslations } from '@i18n/useTranslations';
import type { ShoppingItem } from '@core/calculations';
import { formatEuro } from '@core/utils/money';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import CheckCircle from '@shared/CheckCircle';
import strings from './CartItemRow.i18n';

// The design's row height, and the strike through a name once it is in the cart.
const ROW_MIN_HEIGHT = 60;
const STRIKE_WIDTH = 2;

/** Props of {@link CartItemRow}. */
export interface CartItemRowProps {
    item: ShoppingItem;
    /** Ticked: in the cart. */
    checked: boolean;
    onToggle: (id: number) => void;
}

/**
 * One ingredient to buy (#243): the circle that puts it in the cart, its name,
 * the packages and how much the plan still needs, and their price. Once in the
 * cart, the name and price are struck through.
 * @param props - Component props, see {@link CartItemRowProps}
 * @returns The row
 */
const CartItemRow = ({ item, checked, onToggle }: CartItemRowProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const price = item.pricePerPackage > 0 ? formatEuro(item.estimatedCost, language) : t('noPrice');
    const details = `${t('packages', { count: item.packagesToBuy, grams: item.gramsPerPackage })} · ${t('need', { grams: formatGrams(item.neededGrams, language) })}`;

    // The whole row is the checkbox; the circle only shows its state.
    return (
        <TouchableOpacity
            style={styles.row}
            onPress={withTapFeedback(() => onToggle(item.id))}
            activeOpacity={0.7}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            accessibilityLabel={t(checked ? 'inCart' : 'toCart', { name: item.name })}
            testID={`cart-item-${item.id}`}
        >
            <CheckCircle checked={checked} quiet />
            <View style={styles.info}>
                <Text style={[styles.name, checked ? styles.struck : null]} numberOfLines={2}>{item.name}</Text>
                <Text style={styles.details}>{details}</Text>
            </View>
            <Text style={[styles.price, checked ? styles.struck : null]}>{price}</Text>
            <HapticTap />
        </TouchableOpacity>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: ROW_MIN_HEIGHT,
        paddingVertical: 6,
    },
    info: {
        flex: 1,
        minWidth: 0,
    },
    name: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 17,
        lineHeight: 21,
        color: colors.text,
    },
    details: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 13.5,
        lineHeight: 18,
        marginTop: 1,
        color: colors.textSecondary,
    },
    price: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 17,
        color: colors.text,
    },
    struck: {
        textDecorationLine: 'line-through',
        textDecorationStyle: 'solid',
        color: colors.textMuted,
        // Web draws the strike as thick as the design; native ignores it.
        ...{ textDecorationThickness: STRIKE_WIDTH },
    },
});

export default CartItemRow;
