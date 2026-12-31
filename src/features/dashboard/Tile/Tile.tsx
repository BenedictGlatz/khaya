/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import Card from '@shared/Card';
import { STRESS_DOTS_HEIGHT } from '@features/dashboard/StressDots';

/** Props of {@link Tile}. */
export interface TileProps {
    title: string;
    value?: string;
    /** In the place of the value, a drawing as high as it. */
    valueIcon?: ReactNode;
    /** In the place of the value, something to tap: a row {@link STRESS_DOTS_HEIGHT} high. */
    control?: ReactNode;
    note: string;
    /** How many lines the note may take; 1 unless given. */
    noteLines?: number;
    /** The note in the accent, for a goal reached. */
    noteAccent?: boolean;
    /** Before the note, such as the trend's arrow. */
    noteIcon?: ReactNode;
    /** A button at the right edge. */
    action?: ReactNode;
    onPress: () => void;
    /** Holding the tile does something more, which the hint tells a screen reader. */
    onLongPress?: () => void;
    hint?: string;
    testID: string;
}

/**
 * What every small tile of Start is made of (#331): its name, one figure and a line under it.
 * @param props - Component props, see {@link TileProps}
 * @returns The tile
 */
const Tile = ({ title, value, valueIcon, control, note, noteLines = 1, noteAccent = false, noteIcon, action, onPress, onLongPress, hint, testID }: TileProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <View style={styles.tile}>
            <Card compact onPress={onPress} onLongPress={onLongPress} accessibilityHint={hint} style={[styles.card, action ? styles.withAction : null, control ? styles.withControl : null]} testID={testID}>
                <Text style={styles.title}>{title}</Text>
                {control ? <View style={styles.controlSpace} /> : null}
                {valueIcon}
                {control || valueIcon ? null : <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>}
                <View style={styles.noteRow}>
                    {noteIcon}
                    <Text style={[styles.note, noteAccent ? styles.noteAccent : null]} numberOfLines={noteLines}>{note}</Text>
                </View>
            </Card>
            {/* Beside the card's own press area, not in it: a button in a button is none on the web. */}
            {action ? <View style={styles.action}>{action}</View> : null}
            {control ? <View style={styles.control} pointerEvents="box-none">{control}</View> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    tile: {
        flex: 1,
    },
    card: {
        flex: 1,
        gap: 2,
    },
    // Keeps the texts clear of the button.
    withAction: {
        paddingRight: MIN_TOUCH_TARGET + 20,
    },
    // Title and note are equally high, so the space between them lies in the tile's middle, under the control.
    withControl: {
        justifyContent: 'center',
    },
    controlSpace: {
        height: STRESS_DOTS_HEIGHT,
    },
    control: {
        position: 'absolute',
        left: 14,
        right: 14,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
    },
    title: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    value: {
        ...TEXT.cardTitle,
        color: colors.text,
    },
    noteRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    note: {
        ...TEXT.label,
        flexShrink: 1,
        color: colors.textMuted,
    },
    noteAccent: {
        color: colors.primaryText,
    },
    action: {
        position: 'absolute',
        right: 14,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
    },
});

export default Tile;
