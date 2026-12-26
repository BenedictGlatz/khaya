/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, menuSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import type { MenuAnchor } from './useMenuAnchor';

const ENTRY_HEIGHT = 48;
const HEADER_HEIGHT = 38;
const DIVIDER_HEIGHT = 2;
const PADDING = 4;
const EDGE = 2;
// The least room to the edges of the screen, and between the menu and what it was opened from.
const MARGIN = 24;
const GAP = 4;

/** One line of a {@link PopupMenu}. */
export interface MenuEntry {
    key: string;
    label: string;
    /** What stands before the label, 24 wide: an icon or a numbered circle. */
    mark?: ReactNode;
    /** Red for a loss, the accent for something new. */
    tone?: 'danger' | 'accent';
    disabled?: boolean;
    /** Whether it is chosen, in a menu that chooses. */
    checked?: boolean;
    /** Set off by a line above it. */
    hasDivider?: boolean;
    onPress: () => void;
    testID?: string;
}

/** Props of {@link PopupMenu}. */
export interface PopupMenuProps {
    /** Where it was opened, see `useMenuAnchor`; null while it is closed. */
    anchor: MenuAnchor | null;
    entries: readonly MenuEntry[];
    /** A line above the entries, with a word on its right. */
    title?: string;
    detail?: string;
    /** The word on the right in the accent: no more can be chosen. */
    isDetailStrong?: boolean;
    width: number;
    onClose: () => void;
    testID?: string;
}

/**
 * A small menu beside what it was opened from, over everything else. A tap beside it closes it; an entry closes it
 * only if its own action does, so that several can be chosen.
 * @param props - Component props, see {@link PopupMenuProps}
 * @returns The menu, or nothing while it is closed
 */
const PopupMenu = ({ anchor, entries, title, detail, isDetailStrong = false, width, onClose, testID }: PopupMenuProps): ReactElement | null => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(common);
    const screen = useWindowDimensions();
    if (!anchor) return null;

    const height = 2 * EDGE + PADDING + (title ? HEADER_HEIGHT : 0) + entries.reduce((sum, entry) => sum + ENTRY_HEIGHT + (entry.hasDivider ? DIVIDER_HEIGHT : 0), 0);
    const { place } = anchor;
    // Below what opened it, or as far up as it needs to be seen whole; its right edge under the opener's.
    const top = Math.max(MARGIN, Math.min(place.y + place.height + GAP, screen.height - MARGIN - height));
    const left = Math.max(GAP, Math.min(place.x + place.width - width, screen.width - width - GAP));

    return (
        <Modal visible transparent animationType="none" onRequestClose={onClose}>
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('common:close')} testID={testID ? `${testID}-close` : undefined} />
            {/* Unseen for the moment in which its place is looked up. */}
            <View style={[styles.menu, { top, left, width, maxHeight: screen.height - 2 * MARGIN }, anchor.isMeasured ? null : styles.unseen]} accessibilityRole="menu" testID={testID}>
                {title ? (
                    <View style={styles.header}>
                        <Text style={styles.title} numberOfLines={1}>{title}</Text>
                        {detail ? <Text style={[styles.detail, isDetailStrong ? styles.accent : null]} testID={testID ? `${testID}-detail` : undefined}>{detail}</Text> : null}
                    </View>
                ) : null}
                <ScrollView bounces={false}>
                    {entries.map(entry => (
                        <Pressable
                            key={entry.key}
                            onPress={entry.onPress}
                            disabled={entry.disabled}
                            style={({ pressed }) => [styles.entry, entry.hasDivider ? styles.divided : null, pressed ? styles.pressed : null]}
                            accessibilityRole={entry.checked === undefined ? 'menuitem' : 'checkbox'}
                            aria-checked={entry.checked}
                            testID={entry.testID}
                        >
                            {entry.mark ? <View style={styles.mark}>{entry.mark}</View> : null}
                            <Text style={[styles.label, entry.tone ? styles[entry.tone] : null, entry.disabled ? styles.disabled : null]} numberOfLines={1}>{entry.label}</Text>
                        </Pressable>
                    ))}
                </ScrollView>
            </View>
        </Modal>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    menu: {
        ...menuSurface(colors, isDarkMode),
        position: 'absolute',
        paddingBottom: PADDING,
    },
    unseen: { opacity: 0 },
    header: { height: HEADER_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 6 },
    title: { ...TEXT.secondary, fontFamily: TEXT.label.fontFamily, flex: 1, color: colors.textSecondary },
    detail: { ...TEXT.link, fontSize: 14, color: colors.textSecondary },
    entry: { minHeight: MIN_TOUCH_TARGET, height: ENTRY_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
    divided: { height: ENTRY_HEIGHT + DIVIDER_HEIGHT, borderTopWidth: DIVIDER_HEIGHT, borderTopColor: colors.edge },
    pressed: { backgroundColor: colors.edge },
    mark: { width: 24, alignItems: 'center' },
    label: { ...TEXT.button, flex: 1, color: colors.text },
    accent: { color: colors.primaryText },
    danger: { color: colors.errorText },
    disabled: { color: colors.textMuted },
});

export default PopupMenu;
