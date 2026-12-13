import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import CartItemRow from '@features/cart/CartItemRow';
import { UNSECTIONED_KEY } from '../shoppingList';
import type { ShoppingSection } from '../shoppingList';
import strings from './CartSectionGroup.i18n';

/**
 * The title a store section is shown with: its own name, "Section 3" without
 * one, or "Other" for items without a section.
 * @returns A function giving a section's title in the current language
 */
export const useSectionTitle = (): ((section: ShoppingSection) => string) => {
    const { t } = useTranslations(strings);
    return (section: ShoppingSection): string => {
        if (section.key === UNSECTIONED_KEY) {
            return t('other');
        }
        return section.customName ?? t('section', { num: section.key });
    };
};

/** Props of {@link CartSectionGroup}. */
export interface CartSectionGroupProps {
    section: ShoppingSection;
    isChecked: (id: number) => boolean;
    onToggle: (id: number) => void;
}

/**
 * One store section of the shopping list: a numbered badge with the section's
 * name, then its rows. Items without a section come last under "Other".
 * @param props - Component props, see {@link CartSectionGroupProps}
 * @returns The section
 */
const CartSectionGroup = ({ section, isChecked, onToggle }: CartSectionGroupProps): ReactElement => {
    const { colors } = useTheme();
    const title = useSectionTitle()(section);
    const isUnsectioned = section.key === UNSECTIONED_KEY;

    return (
        <View style={styles.sectionGroup}>
            <View style={styles.sectionHeaderRow}>
                <View style={[styles.sectionBadge, { backgroundColor: colors.primary + '20' }]}>
                    {isUnsectioned ? null : (
                        <Text style={[styles.sectionBadgeNum, { color: colors.primary }]}>
                            {section.key}.
                        </Text>
                    )}
                    <Text style={[styles.sectionTitle, { color: colors.text }]} numberOfLines={1}>
                        {title}
                    </Text>
                </View>
                <View style={[styles.sectionLine, { backgroundColor: colors.surfaceLight }]} />
            </View>
            {section.items.map(item => (
                <CartItemRow key={item.id} item={item} checked={isChecked(item.id)} onToggle={onToggle} />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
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
});

export default CartSectionGroup;
