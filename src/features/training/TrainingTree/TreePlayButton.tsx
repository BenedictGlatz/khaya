/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { smallSurface } from '@theme/surfaces';
import { PlayIcon } from '../TrainingIcons';

const SIZE = 52;
const SMALLEST = 0.4;

/** Props of {@link TreePlayButton}. */
export interface TreePlayButtonProps {
    /** The next training, in the accent; the others are neutral. */
    isMain: boolean;
    /** What it does, for a screen reader. */
    label: string;
    onPress: () => void;
    /** 0 to 1 while it pops up on a new day. */
    arrival: number;
    testID?: string;
}

/**
 * The round play button of a training in the tree.
 * @param props - Component props, see {@link TreePlayButtonProps}
 * @returns The button
 */
const TreePlayButton = ({ isMain, label, onPress, arrival, testID }: TreePlayButtonProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const color = isMain ? colors.onPrimary : colors.text;
    return (
        <Pressable
            onPress={onPress}
            style={[styles.button, isMain ? styles.main : styles.other, { opacity: arrival, transform: [{ scale: SMALLEST + (1 - SMALLEST) * arrival }] }]}
            accessibilityRole="button"
            accessibilityLabel={label}
            testID={testID}
        >
            {/* The triangle's middle of mass, not its box's, belongs in the middle of the circle. */}
            <View style={styles.icon}><PlayIcon color={color} /></View>
        </Pressable>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    button: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
    main: { backgroundColor: colors.primary },
    other: smallSurface(colors),
    icon: { transform: [{ translateX: 1.5 }] },
});

export default TreePlayButton;
