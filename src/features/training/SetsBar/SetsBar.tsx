/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { setsBar, statusOfSets } from '@core/training';
import type { SetAims } from '@core/training';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import StatusFill from '../StatusFill';

// The sets the whole width stands for, in every row: the highest range and room for what goes beyond. Even more fills the width.
const SCALE = 36;

/** Props of {@link SetsBar}. */
export interface SetsBarProps {
    /** The weekly sets, drop sets included. */
    total: number;
    aims: SetAims;
    height: number;
    /** Gets the status at its end, such as `-low`. */
    testID: string;
}

/**
 * The weekly sets of a body part as a bar: up to the minimum, on to the best range, through it, and in another colour what goes beyond.
 * @param props - Component props, see {@link SetsBarProps}
 * @returns The bar
 */
const SetsBar = ({ total, aims, height, testID }: SetsBarProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const status = statusOfSets({ sets: total, drops: 0 }, aims);
    const { pieces, beyond } = setsBar(total, aims);
    const share = (sets: number): `${number}%` => `${(sets / SCALE) * 100}%`;
    return (
        <View style={styles.bar} testID={`${testID}-${status}`}>
            {pieces.map((piece, index) => (
                <View key={index} style={[styles.piece, { height, borderRadius: height / 2, width: share(piece.sets) }]}>
                    {piece.filled > 0 ? <StatusFill status={status === 'high' ? 'best' : status} height={height} width={`${piece.filled * 100}%`} /> : null}
                </View>
            ))}
            {beyond > 0 ? <View style={[styles.beyond, { width: share(beyond) }]}><StatusFill status="high" height={height} testID={`${testID}-beyond`} /></View> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    bar: { flexDirection: 'row' },
    piece: { marginRight: 3, backgroundColor: colors.track, overflow: 'hidden' },
    beyond: { flexShrink: 1 },
});

export default SetsBar;
