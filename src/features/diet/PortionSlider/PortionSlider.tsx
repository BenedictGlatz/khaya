/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { tapFeedback } from '@core/haptics';
import { portionAtPosition, positionOfPortion } from '@features/diet/portionMath';

const THUMB_SIZE = 28;

/** Props of {@link PortionSlider}. */
export interface PortionSliderProps {
    /** The portions shown. */
    value: number;
    /** The right end of the track. */
    max: number;
    /** Called with every new step while the finger moves. */
    onChange: (portions: number) => void;
    /** Read out by screen readers. */
    label: string;
}

/**
 * A horizontal slider for portions in steps of 0.1: the finger may touch
 * anywhere on the track and drag left (fewer) or right (more); every step is
 * felt as a short tick where the device can.
 * @param props - Component props, see {@link PortionSliderProps}
 * @returns The track with its thumb
 */
const PortionSlider = ({ value, max, onChange, label }: PortionSliderProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const [width, setWidth] = useState(0);

    // The responder is made once; the latest values are read through a ref.
    const latest = useRef({ value, max, width, onChange });
    latest.current = { value, max, width, onChange };
    const startX = useRef(0);

    const moveTo = (x: number): void => {
        const { max: end, width: trackWidth, value: shown, onChange: report } = latest.current;
        const next = portionAtPosition(x, trackWidth, end);
        if (next === shown) return;
        latest.current.value = next;
        tapFeedback();
        report(next);
    };

    const drag = useRef(PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        // The slider keeps the finger, so a sideways drag never turns the page behind it.
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event: GestureResponderEvent) => {
            startX.current = event.nativeEvent.locationX;
            moveTo(startX.current);
        },
        onPanResponderMove: (_event, gesture) => moveTo(startX.current + gesture.dx),
    })).current;

    const thumbLeft = positionOfPortion(value, width, max);

    return (
        <View
            style={styles.touchArea}
            onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
            accessibilityRole="adjustable"
            accessibilityLabel={label}
            testID="portion-slider"
            {...drag.panHandlers}
        >
            {/* Track, filled part and thumb take no touches, so the finger's position is read on the track itself. */}
            <View style={styles.track} pointerEvents="none">
                <View style={[styles.fill, { width: thumbLeft }]} />
            </View>
            <View style={[styles.thumb, { left: thumbLeft - THUMB_SIZE / 2 }]} pointerEvents="none" />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Taller than the track, so it is easy to hit.
    touchArea: {
        height: 48,
        justifyContent: 'center',
        marginHorizontal: THUMB_SIZE / 2,
    },
    track: {
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.surfaceLight,
        overflow: 'hidden',
    },
    fill: {
        height: 6,
        backgroundColor: colors.primary,
    },
    thumb: {
        position: 'absolute',
        width: THUMB_SIZE,
        height: THUMB_SIZE,
        borderRadius: THUMB_SIZE / 2,
        backgroundColor: colors.primary,
        borderWidth: 3,
        borderColor: colors.surface,
    },
});

export default PortionSlider;
