/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import Card from '@shared/Card';
import ChameleonBadge from '@shared/ChameleonBadge';

// Sizes from the design: the round wash behind the chameleon, the button.
const CIRCLE_SIZE = 150;
const ACTION_HEIGHT = 52;
// The smaller wash of the bare version.
const BARE_CIRCLE_SIZE = 120;

/** Props of {@link EmptyState}. */
export interface EmptyStateProps {
    title: string;
    message: string;
    /** A button below the message, such as "To the planner"; left out, there is none. */
    actionLabel?: string;
    onAction?: () => void;
    actionTestID?: string;
    /** Without the card and a size smaller, for a sheet that already is the surface. */
    bare?: boolean;
    /** The chameleon's scene: happy by default, asleep where there is nothing yet. */
    scene?: 'happy' | 'sleeping';
}

/**
 * What a page shows while it has nothing to list (#243): a card with the happy
 * chameleon on the faint accent, a title, a line saying how to fill the page,
 * and a button that goes there.
 * @param props - Component props, see {@link EmptyStateProps}
 * @returns The card
 */
const EmptyState = ({ title, message, actionLabel, onAction, actionTestID, bare = false, scene = 'happy' }: EmptyStateProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);

    const content = (
        <>
            <ChameleonBadge
                size={bare ? BARE_CIRCLE_SIZE : CIRCLE_SIZE}
                scene={scene}
                color={colors.primary}
                washColor={colors.primarySoft}
                markColor={colors.textSecondary}
            />
            <Text style={[styles.title, bare && styles.bareTitle]} accessibilityRole="header">{title}</Text>
            <Text style={[styles.message, bare && styles.bareMessage]}>{message}</Text>
            {actionLabel && onAction ? (
                <TouchableOpacity style={styles.action} onPress={onAction} accessibilityRole="button" testID={actionTestID}>
                    <Text style={styles.actionText}>{actionLabel}</Text>
                </TouchableOpacity>
            ) : null}
        </>
    );
    if (bare) return <View style={styles.bare}>{content}</View>;
    return <Card style={styles.card}>{content}</Card>;
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        alignItems: 'center',
        paddingVertical: 36,
        paddingHorizontal: 24,
    },
    bare: {
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 10,
    },
    bareTitle: {
        fontSize: 20,
        lineHeight: 25,
        marginTop: 14,
    },
    bareMessage: {
        fontSize: 15,
        marginTop: 6,
    },
    title: {
        ...TEXT.cardTitle,
        fontSize: 26,
        lineHeight: 31,
        marginTop: 22,
        textAlign: 'center',
        color: colors.text,
    },
    message: {
        ...TEXT.secondary,
        fontSize: 16,
        lineHeight: 22,
        marginTop: 8,
        textAlign: 'center',
        color: colors.textSecondary,
    },
    // A pill as wide as its words, not the card: one step, not the page's main action.
    action: {
        height: ACTION_HEIGHT,
        borderRadius: ACTION_HEIGHT / 2,
        paddingHorizontal: 20,
        marginTop: 22,
        justifyContent: 'center',
        backgroundColor: colors.primary,
    },
    actionText: {
        fontFamily: FONT_FAMILY.body800,
        fontSize: 17,
        color: colors.onPrimary,
    },
});

export default EmptyState;
