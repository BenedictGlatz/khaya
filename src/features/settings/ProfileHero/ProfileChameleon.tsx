import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { CHAMELEON_FRONT_VIEW, ChameleonShapes, chameleonTones } from '@shared/Chameleon';
import { tapFeedback } from '@core/haptics';
import { playSound } from '@core/sound';
import HapticTap from '@shared/HapticTap';
import { EYE_RADIUS, FRONT_EYES, FRONT_FEET, FRONT_LEAF, PUPIL_RADIUS, bendPoint, frontOutline, shutEye } from './chameleonFront';
import type { FrontPoint, FrontPose } from './chameleonFront';
import { useChameleonFront } from './useChameleonFront';

const VIEW_BOX = `${CHAMELEON_FRONT_VIEW.x} ${CHAMELEON_FRONT_VIEW.y} ${CHAMELEON_FRONT_VIEW.width} ${CHAMELEON_FRONT_VIEW.height}`;
// Where the pupils sit in the eyes when it looks ahead, as drawn.
const PUPIL_PLACE = { x: 1.05, y: 0.2 } as const;
const LID_WIDTH = 2.7;
// Surprised, its eyes get this much wider and the pupils this much smaller.
const EYE_WIDENS = 0.1;
const PUPIL_SHRINKS = 0.22;
// How high it squeaks, 1 as recorded.
const POKE_LOWEST = 0.94;
const POKE_SPREAD = 0.14;

interface EyeProps {
    eye: FrontPoint;
    pose: FrontPose;
    white: string;
    ink: string;
}

const Eye = ({ eye, pose, white, ink }: EyeProps): ReactElement => {
    const middle = bendPoint(eye, pose.tilt);
    const pupil = bendPoint({ x: eye.x + PUPIL_PLACE.x + pose.lookX, y: eye.y + PUPIL_PLACE.y }, pose.tilt);
    return (
        <G>
            <Circle cx={middle.x} cy={middle.y} r={EYE_RADIUS * (1 + EYE_WIDENS * pose.surprise)} fill={white} />
            {pose.eyes === 'open' ? (
                <Circle cx={pupil.x} cy={pupil.y} r={PUPIL_RADIUS * (1 - PUPIL_SHRINKS * pose.surprise)} fill={ink} />
            ) : (
                <Path
                    d={shutEye(eye, pose.tilt, pose.eyes === 'squeezed')}
                    fill="none"
                    stroke={ink}
                    strokeWidth={LID_WIDTH}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    testID="profile-chameleon-lid"
                />
            )}
        </G>
    );
};

/** Props of {@link ProfileChameleon}. */
export interface ProfileChameleonProps {
    /** The diameter of the round frame it stands in, all of which answers to a finger, in points. */
    size: number;
    /** How wide the figure is drawn, in points; its height follows. */
    width: number;
    /** Its skin: the accent, as #RRGGBB. */
    color: string;
}

/**
 * The chameleon in the round frame of the profile, seen from the front: it lays its head to the side
 * and blinks by itself, and can be poked. It is separate from the card so that only this is drawn
 * again while it moves. The frame itself stays with the card.
 * @param props - Component props, see {@link ProfileChameleonProps}
 * @returns The figure with its touch area
 */
const ProfileChameleon = ({ size, width, color }: ProfileChameleonProps): ReactElement => {
    const { pose, onPoke, onLetGo } = useChameleonFront();
    const tones = chameleonTones(color);
    const handlePressIn = (event: GestureResponderEvent): void => {
        tapFeedback();
        // Never twice quite the same voice.
        playSound('poke', POKE_LOWEST + Math.random() * POKE_SPREAD);
        const { locationX } = event.nativeEvent;
        // Should a platform leave out the place, it gives way to the right.
        onPoke(Number.isFinite(locationX) ? locationX / size : 0);
    };
    return (
        // Pure decoration: a screen reader and the keyboard pass over it.
        <Pressable
            style={[styles.touch, { width: size, height: size }]}
            onPressIn={handlePressIn}
            onPressOut={onLetGo}
            accessible={false}
            focusable={false}
            aria-hidden
            testID="profile-chameleon"
        >
            <Svg
                width={width}
                height={(width * CHAMELEON_FRONT_VIEW.height) / CHAMELEON_FRONT_VIEW.width}
                viewBox={VIEW_BOX}
                style={styles.figure}
                pointerEvents="none"
            >
                <G transform={pose.bodyTransform}>
                    <G transform={pose.leafTransform}><ChameleonShapes shapes={FRONT_LEAF} color={color} /></G>
                    <ChameleonShapes shapes={FRONT_FEET} color={color} />
                    <Path d={frontOutline(pose.tilt)} fill={tones.main} />
                    {FRONT_EYES.map((eye) => <Eye key={eye.x} eye={eye} pose={pose} white={tones.eye} ink={tones.ink} />)}
                </G>
            </Svg>
            <HapticTap />
        </Pressable>
    );
};

const styles = StyleSheet.create({
    touch: { alignItems: 'center', justifyContent: 'center' },
    figure: { overflow: 'visible' },
});

export default ProfileChameleon;
