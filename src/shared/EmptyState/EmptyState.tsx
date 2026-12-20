/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { G } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import Card from '@shared/Card';
import Chameleon, { CHAMELEON_VIEW } from '@shared/Chameleon';

// Sizes from the design: the round wash behind the chameleon, the drawing in it, the button.
const CIRCLE_SIZE = 150;
const CHAMELEON_WIDTH = 128;
const ACTION_HEIGHT = 52;
// The smaller wash and drawing of the bare version.
const BARE_CIRCLE_SIZE = 120;
const BARE_CHAMELEON_WIDTH = 100;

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
}

/**
 * What a page shows while it has nothing to list (#243): a card with the happy
 * chameleon on the faint accent, a title, a line saying how to fill the page,
 * and a button that goes there.
 * @param props - Component props, see {@link EmptyStateProps}
 * @returns The card
 */
const EmptyState = ({ title, message, actionLabel, onAction, actionTestID, bare = false }: EmptyStateProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const chameleonWidth = bare ? BARE_CHAMELEON_WIDTH : CHAMELEON_WIDTH;
    const drawingHeight = CHAMELEON_VIEW.height * (chameleonWidth / CHAMELEON_VIEW.width);

    const content = (
        <>
            <View style={[styles.circle, bare && styles.bareCircle]}>
                <Svg width={chameleonWidth} height={drawingHeight} viewBox={`0 0 ${CHAMELEON_VIEW.width} ${CHAMELEON_VIEW.height}`}>
                    <G>
                        <Chameleon color={colors.primary} pose="happy" />
                    </G>
                </Svg>
            </View>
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
    bareCircle: {
        width: BARE_CIRCLE_SIZE,
        height: BARE_CIRCLE_SIZE,
        borderRadius: BARE_CIRCLE_SIZE / 2,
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
    circle: {
        width: CIRCLE_SIZE,
        height: CIRCLE_SIZE,
        borderRadius: CIRCLE_SIZE / 2,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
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
