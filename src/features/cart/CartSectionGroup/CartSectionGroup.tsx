import React from 'react';
import type { ReactElement } from 'react';
import { Animated, View, Text, StyleSheet, Pressable } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import CartItemRow from '@features/cart/CartItemRow';
import { UNSECTIONED_KEY } from '@core/calculations';
import type { ShoppingSection } from '@core/calculations';
import strings from './CartSectionGroup.i18n';
import { DRAG_LONG_PRESS_MS } from '@core/constants';
import { TEXT } from '@theme/typography';
import { LIST_ITEM_GAP, SMALL_EDGE_WIDTH } from '@theme/surfaces';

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
    /** Shows only the header, while the sections are put in another order. */
    collapsed?: boolean;
    /** Whether this section is the one being dragged. */
    pickedUp?: boolean;
    /** A long press on the header picks the section up; without it the header is not draggable. */
    onLongPress?: () => void;
    /** The header let go: ends a drag that never moved. */
    onPressOut?: () => void;
    /** The header touched: ends a text selection, so a long press is not the browser's. */
    onPressIn?: () => void;
    onLayout?: (event: LayoutChangeEvent) => void;
    /** Moves the section while sections are dragged: under the finger, or aside to make room. */
    motion?: { transform: { translateY: Animated.Value }[]; zIndex: number };
}

/**
 * One store section of the shopping list: a numbered badge with the section's
 * name, then its rows. Items without a section come last under "Other". A long
 * press on a numbered section's header picks it up, to drag it to another place.
 * @param props - Component props, see {@link CartSectionGroupProps}
 * @returns The section
 */
const CartSectionGroup = ({
    section, isChecked, onToggle, collapsed = false, pickedUp = false, onLongPress, onPressOut, onPressIn, onLayout, motion,
}: CartSectionGroupProps): ReactElement => {
    const { colors } = useTheme();
    const title = useSectionTitle()(section);
    const isUnsectioned = section.key === UNSECTIONED_KEY;

    return (
        <Animated.View style={[collapsed ? styles.collapsedGroup : styles.sectionGroup, motion]} onLayout={onLayout}>
            <Pressable
                style={styles.sectionHeaderRow}
                onLongPress={onLongPress}
                onPressOut={onPressOut}
                onPressIn={onPressIn}
                delayLongPress={DRAG_LONG_PRESS_MS}
                disabled={!onLongPress}
                testID={`cart-section-${section.key}`}
            >
                <View
                    style={[
                        styles.sectionBadge,
                        { backgroundColor: colors.primarySoft },
                        // Held: solid, so the sections it passes do not show through.
                        pickedUp ? [styles.pickedUp, { borderColor: colors.primary, backgroundColor: colors.surface, shadowColor: colors.text }] : null,
                    ]}
                >
                    {isUnsectioned ? null : (
                        <Text selectable={false} style={[styles.sectionBadgeNum, { color: colors.primaryText }]}>
                            {section.key}.
                        </Text>
                    )}
                    <Text selectable={false} style={[styles.sectionTitle, { color: colors.text }]} numberOfLines={1}>
                        {title}
                    </Text>
                </View>
                <View style={[styles.sectionLine, { backgroundColor: colors.line }]} />
            </Pressable>
            {collapsed ? null : (
                <View style={styles.rows}>
                    {section.items.map(item => (
                        <CartItemRow key={item.id} item={item} checked={isChecked(item.id)} onToggle={onToggle} />
                    ))}
                </View>
            )}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    sectionGroup: { marginBottom: 22 },
    collapsedGroup: { marginBottom: 4 },
    rows: { gap: LIST_ITEM_GAP },
    pickedUp: { borderWidth: SMALL_EDGE_WIDTH, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        gap: 10,
    },
    sectionBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: 'transparent',
        gap: 6,
    },
    sectionBadgeNum: { ...TEXT.link },
    sectionTitle: { ...TEXT.link },
    sectionLine: { flex: 1, height: 1 },
});

export default CartSectionGroup;
