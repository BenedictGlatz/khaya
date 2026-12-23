/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import type { ShoppingItem } from '@core/calculations';
import { formatGrams } from '@core/utils/amounts';
import { useTranslations } from '@i18n/useTranslations';
import { CheckIcon } from '@shared/icons';
import strings from './InStockList.i18n';

// Sizes from the design: the row, the tick's round wash, its corners.
const ROW_MIN_HEIGHT = 60;
const TICK_CIRCLE = 36;
const ROW_RADIUS = 24;

/** Props of {@link InStockList}. */
export interface InStockListProps {
    /** The items the stock covers: nothing of them to buy. */
    items: ShoppingItem[];
}

/**
 * What the plan needs but the stock already covers (#243), folded into one
 * dashed row naming the first few; a tap unfolds the list with how much of
 * each is in stock and needed.
 * @param props - Component props, see {@link InStockListProps}
 * @returns The row, unfolded with its items
 */
const InStockList = ({ items }: InStockListProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const [open, setOpen] = useState(false);

    return (
        <View style={styles.box}>
            <TouchableOpacity
                style={styles.header}
                onPress={() => setOpen(current => !current)}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                accessibilityHint={open ? t('hide') : t('show')}
                testID="cart-in-stock"
            >
                <View style={styles.tick}>
                    <CheckIcon color={colors.primaryText} size={18} strokeWidth={2.8} />
                </View>
                <View style={styles.texts}>
                    <Text style={styles.title}>{t('title', { count: items.length })}</Text>
                    {open ? null : (
                        <Text style={styles.names} numberOfLines={1}>{items.map(item => item.name).join(', ')}</Text>
                    )}
                </View>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={open ? styles.chevronOpen : null}>
                    <Path d="M6 9L12 15L18 9" stroke={colors.textMuted} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
            </TouchableOpacity>
            {open ? (
                <View style={styles.list}>
                    {items.map(item => (
                        <View key={item.id} style={styles.item} testID={`cart-in-stock-${item.id}`}>
                            <Text style={styles.itemName}>{item.name}</Text>
                            <Text style={styles.itemStock}>{t('stock', { stock: formatGrams(item.gramsInStock, language), need: formatGrams(item.totalGrams, language) })}</Text>
                        </View>
                    ))}
                </View>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    box: {
        borderRadius: ROW_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderStyle: 'dashed',
        borderColor: colors.line,
        paddingHorizontal: 16,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: ROW_MIN_HEIGHT,
    },
    tick: {
        width: TICK_CIRCLE,
        height: TICK_CIRCLE,
        borderRadius: TICK_CIRCLE / 2,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    texts: {
        flex: 1,
        minWidth: 0,
    },
    title: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 16,
        color: colors.text,
    },
    names: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 13.5,
        color: colors.textSecondary,
    },
    chevronOpen: {
        transform: [{ rotate: '180deg' }],
    },
    list: {
        paddingBottom: 12,
        gap: 10,
    },
    item: {
        paddingLeft: TICK_CIRCLE + 12,
    },
    itemName: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 15,
        color: colors.text,
    },
    itemStock: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 13,
        color: colors.textSecondary,
    },
});

export default InStockList;
