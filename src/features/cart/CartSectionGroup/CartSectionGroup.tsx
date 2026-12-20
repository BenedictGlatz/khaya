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
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';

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

/** Props of {@link CartGroupHeader}. */
export interface CartGroupHeaderProps {
    title: string;
    /** Muted after the title: the section's number, or how many are in the cart. */
    note?: string;
}

/**
 * The header of a group inside the shopping list: its name in small capitals
 * on the accent, a muted note, and a line to the edge.
 * @param props - Component props, see {@link CartGroupHeaderProps}
 * @returns The header
 */
export const CartGroupHeader = ({ title, note }: CartGroupHeaderProps): ReactElement => {
    const { colors } = useTheme();
    return (
        <View style={styles.headerRow}>
            <Text selectable={false} style={[styles.title, { color: colors.primaryText }]} numberOfLines={1}>
                {title}
            </Text>
            {note ? <Text selectable={false} style={[styles.note, { color: colors.textMuted }]}>{note}</Text> : null}
            <View style={[styles.line, { backgroundColor: colors.line }]} />
        </View>
    );
};

/**
 * One store section of the shopping list (#243): its header, then its rows.
 * Items without a section come last. A long press on a numbered section's
 * header picks it up, to drag it to another place.
 * @param props - Component props, see {@link CartSectionGroupProps}
 * @returns The section
 */
const CartSectionGroup = ({
    section, isChecked, onToggle, collapsed = false, pickedUp = false, onLongPress, onPressOut, onPressIn, onLayout, motion,
}: CartSectionGroupProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const title = useSectionTitle()(section);
    // A named section also shows its number, as the store's order is by number.
    const note = section.key !== UNSECTIONED_KEY && section.customName ? t('sectionShort', { num: section.key }) : undefined;

    return (
        <Animated.View
            style={[
                pickedUp ? [styles.pickedUp, { borderColor: colors.primary, backgroundColor: colors.surface, shadowColor: colors.text }] : null,
                motion,
            ]}
            onLayout={onLayout}
        >
            <Pressable
                onLongPress={onLongPress}
                onPressOut={onPressOut}
                onPressIn={onPressIn}
                delayLongPress={DRAG_LONG_PRESS_MS}
                disabled={!onLongPress}
                testID={`cart-section-${section.key}`}
            >
                <CartGroupHeader title={title} note={note} />
            </Pressable>
            {collapsed ? null : section.items.map(item => (
                <CartItemRow key={item.id} item={item} checked={isChecked(item.id)} onToggle={onToggle} />
            ))}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    // Held: solid, so the sections it passes do not show through.
    pickedUp: {
        borderWidth: SMALL_EDGE_WIDTH,
        borderRadius: 16,
        paddingHorizontal: 8,
        marginHorizontal: -8,
        shadowOpacity: 0.35,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 8,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingTop: 14,
        paddingBottom: 2,
    },
    title: { fontFamily: FONT_FAMILY.body800, fontSize: 12.5, letterSpacing: 1, textTransform: 'uppercase', flexShrink: 1 },
    note: { ...TEXT.secondary },
    line: { flex: 1, height: 1.5 },
});

export default CartSectionGroup;
