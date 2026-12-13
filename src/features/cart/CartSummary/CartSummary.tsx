import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { CheckIcon } from '@shared/icons';
import strings from './CartSummary.i18n';

/** Props of {@link CartSummary}. */
export interface CartSummaryProps {
    buyableCount: number;
    inStockCount: number;
    allChecked: boolean;
    onToggleAll: () => void;
}

/**
 * The card above the shopping list: how many items need buying, how many the
 * stock covers, and a button that ticks or unticks every item to buy.
 * @param props - Component props, see {@link CartSummaryProps}
 * @returns The summary card
 */
const CartSummary = ({ buyableCount, inStockCount, allChecked, onToggleAll }: CartSummaryProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);

    return (
        <View style={[styles.summaryBar, { backgroundColor: colors.surface }]}>
            <View style={styles.summaryTop}>
                <View>
                    <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('itemsToBuy')}</Text>
                    <Text style={[styles.summaryValue, { color: colors.text }]}>
                        {t('count', { count: buyableCount })}
                    </Text>
                </View>
                <View style={styles.summaryRight}>
                    <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('alreadyInStock')}</Text>
                    <Text style={[styles.summaryValue, { color: colors.success }]}>
                        {t('count', { count: inStockCount })}
                    </Text>
                </View>
            </View>
            {buyableCount > 0 ? (
                <TouchableOpacity
                    style={[
                        styles.selectAllButton,
                        { backgroundColor: colors.primary + '18', borderColor: colors.primary + '40' },
                    ]}
                    onPress={onToggleAll}
                    activeOpacity={0.7}
                >
                    <View style={[
                        styles.selectAllCheckbox,
                        {
                            borderColor: allChecked ? colors.primary : colors.textMuted,
                            backgroundColor: allChecked ? colors.primary : 'transparent',
                        },
                    ]}>
                        {allChecked ? <CheckIcon color={colors.onPrimary} size={18} strokeWidth={2.5} /> : null}
                    </View>
                    <Text style={[styles.selectAllText, { color: colors.text }]}>
                        {allChecked ? t('deselectAll') : t('selectAll')}
                    </Text>
                </TouchableOpacity>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    summaryBar: {
        padding: 16,
        borderRadius: 14,
        marginBottom: 16,
    },
    summaryTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    summaryRight: { alignItems: 'flex-end' },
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
});

export default CartSummary;
