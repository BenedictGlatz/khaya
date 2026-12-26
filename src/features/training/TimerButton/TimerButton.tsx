import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { PlayIcon } from '../TrainingIcons';

const SIZE = 48;

/** Props of {@link TimerButton}. */
export interface TimerButtonProps {
    label: string;
    onPress: () => void;
    testID: string;
}

/**
 * The round button that starts the timer of an exercise by time.
 * @param props - Component props, see {@link TimerButtonProps}
 * @returns The button
 */
const TimerButton = ({ label, onPress, testID }: TimerButtonProps): ReactElement => {
    const { colors } = useTheme();
    return (
        <Pressable style={[styles.button, { backgroundColor: colors.primary }]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID}>
            {/* The triangle's middle of mass, not its box's, belongs in the middle of the circle. */}
            <View style={styles.icon}><PlayIcon color={colors.onPrimary} size={22} /></View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    button: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
    icon: { transform: [{ translateX: 1 }] },
});

export default TimerButton;
