import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { GripIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';

/** Props of {@link DragGrip}. */
export interface DragGripProps {
    /** What it moves, and the two moves a screen reader offers instead of dragging. */
    label: string;
    upLabel: string;
    downLabel: string;
    /** The finger is on it: the row can be dragged at once. */
    onPickUp: () => void;
    onRelease: () => void;
    /** One place up (-1) or down (1). */
    onMove: (by: number) => void;
    testID: string;
}

/**
 * The three lines at the end of a row that is dragged by them.
 * @param props - Component props, see {@link DragGripProps}
 * @returns The grip
 */
const DragGrip = ({ label, upLabel, downLabel, onPickUp, onRelease, onMove, testID }: DragGripProps): ReactElement => {
    const { colors } = useTheme();
    return (
        <Pressable
            style={styles.grip}
            onPressIn={onPickUp}
            onPressOut={onRelease}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityActions={[{ name: 'moveUp', label: upLabel }, { name: 'moveDown', label: downLabel }]}
            onAccessibilityAction={event => onMove(event.nativeEvent.actionName === 'moveUp' ? -1 : 1)}
            testID={testID}
        >
            <GripIcon color={colors.textMuted} size={22} strokeWidth={2.2} />
        </Pressable>
    );
};

const styles = StyleSheet.create({
    grip: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, alignItems: 'center', justifyContent: 'center', userSelect: 'none' },
});

export default DragGrip;
