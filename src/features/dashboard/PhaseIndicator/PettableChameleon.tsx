import React, { useRef } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { G } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import { tapFeedback } from '@core/haptics';
import HapticTap from '@shared/HapticTap';
import type { GoalPhase } from '@core/calculations';
import { BRANCH_VIEW } from '@features/dashboard/phaseBranch';
import type { BranchPoint } from '@features/dashboard/phaseBranch';
import { useLickTrigger } from '@features/dashboard/ChameleonLick';
import Breathing from './Breathing';
import PhaseChameleon from './PhaseChameleon';
import { usePhaseChameleon } from './usePhaseChameleon';

// In the branch's drawing units: the chameleon's scale, and how far its feet sink onto the branch.
const CHAMELEON_SCALE = 0.62;
const CHAMELEON_SINK = 2;
// The part that answers to a finger, from the chameleon's feet: just the figure, in the same units.
const TOUCH = { left: 45, above: 68, width: 82, height: 70 } as const;

// On the web a tap shorter than 50 ms counts as a press, with its in and out, only if there is an `onPress`.
const noticeQuickTaps = (): void => undefined;

/** Props of {@link PettableChameleon}. */
export interface PettableChameleonProps {
    phase: GoalPhase;
    /** Where on the branch its feet stand, in the branch's drawing units. */
    spot: BranchPoint;
    /** Whether the goal is reached. */
    isDone: boolean;
    /** The size the branch is drawn in, in points. */
    width: number;
    height: number;
}

/**
 * The chameleon on the branch, drawn in a layer of its own right above it, with the touch area that
 * lets it be stroked. It is separate from the card so that only this layer is drawn again on every
 * frame of the stroking.
 * @param props - Component props, see {@link PettableChameleonProps}
 * @returns The layer, filling the branch's box
 */
const PettableChameleon = ({ phase, spot, isDone, width, height }: PettableChameleonProps): ReactElement => {
    const { colors } = useTheme();
    const unit = width / BRANCH_VIEW.width;
    const feet = { x: spot.x * unit, y: (spot.y - CHAMELEON_SINK) * unit };
    // Patted a few times, it licks the screen (ChameleonLick); meanwhile it is not here.
    const box = useRef<View>(null);
    const { isLicking, onPat, onPatEnd } = useLickTrigger((found) => {
        box.current?.measureInWindow((x, y) => found({ feet: { x: x + feet.x, y: y + feet.y }, unit }));
    });
    const { isBlinking, pet, idle, onPressIn, onPressOut } = usePhaseChameleon(isLicking);
    const touchArea = {
        left: (spot.x - TOUCH.left) * unit,
        top: (spot.y - TOUCH.above) * unit,
        width: TOUCH.width * unit,
        height: TOUCH.height * unit,
    };
    const handlePressIn = (): void => {
        tapFeedback();
        onPressIn();
        onPat();
    };
    const handlePressOut = (): void => {
        onPressOut();
        onPatEnd();
    };
    return (
        <View ref={box} style={[styles.box, { width, height }]} pointerEvents="box-none">
            <View style={isLicking ? styles.away : null} pointerEvents="none">
                <Breathing width={width} height={height} feet={feet}>
                    <Svg width={width} height={height} viewBox={`0 0 ${BRANCH_VIEW.width} ${BRANCH_VIEW.height}`} style={styles.layer} pointerEvents="none">
                        <G transform={`translate(${spot.x} ${spot.y - CHAMELEON_SINK}) scale(${CHAMELEON_SCALE})`}>
                            <PhaseChameleon
                                phase={phase}
                                color={colors.primary}
                                heartColor={colors.protein}
                                isDone={isDone}
                                isBlinking={isBlinking}
                                pet={pet}
                                idle={idle}
                            />
                        </G>
                    </Svg>
                </Breathing>
            </View>
            {/* Pure decoration: a screen reader and the keyboard pass over it. */}
            <Pressable
                style={[styles.touch, touchArea]}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                onPress={noticeQuickTaps}
                accessible={false}
                focusable={false}
                aria-hidden
                testID="phase-chameleon"
            >
                <HapticTap />
            </Pressable>
        </View>
    );
};

const styles = StyleSheet.create({
    box: {
        position: 'absolute',
        left: 0,
        top: 0,
    },
    away: {
        opacity: 0,
    },
    layer: {
        position: 'absolute',
        left: 0,
        top: 0,
        overflow: 'visible',
    },
    touch: {
        position: 'absolute',
    },
});

export default PettableChameleon;
