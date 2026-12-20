import React, { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import type { AccessibilityActionEvent, GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { DEFAULT_ACCENT_HUE, MAX_ACCENT_HUE, accentName, clampHue, deriveAccent } from '@theme/accent';
import type { AccentName } from '@theme/accent';
import Chameleon, { CHAMELEON_MOUTH, TONGUE, WHITE } from '@shared/Chameleon';

/** Props of {@link AccentPicker}. */
export interface AccentPickerProps {
    /** The chosen hue, or null for the default accent. */
    hue: number | null;
    /** Called with the new hue once the finger lets go. */
    onPick: (hue: number) => void;
    /** The picker's name for a screen reader. */
    accessibilityLabel: string;
    /** The spoken name of each colour. */
    colorName: (name: AccentName) => string;
    testID?: string;
}

// The drawing's own box, as in the design; it scales to the width it gets.
const VIEW_WIDTH = 308;
const VIEW_HEIGHT = 112;
// The colour band: where it starts, how wide and high, and where its thumb rides.
const BAND_LEFT = 4;
const BAND_TOP = 64;
const BAND_WIDTH = 300;
const BAND_HEIGHT = 44;
const THUMB_INSET = BAND_HEIGHT / 2;
const THUMB_TRAVEL = BAND_WIDTH - 2 * THUMB_INSET;
const THUMB_Y = BAND_TOP + BAND_HEIGHT / 2;
const RING_RADIUS = 15;
const TIP_RADIUS = 11;
const RING_WIDTH = 3;
const TONGUE_WIDTH = 3.6;
const TIP_EDGE_WIDTH = 4;
// The band shows the accent of every 30° of hue.
const STOP_COUNT = 13;
const STOP_HUE_STEP = 30;
// The chameleon stands on the band, at 80 % size, a little before the thumb and facing it.
const CHAMELEON_SCALE = 0.8;
const CHAMELEON_GROUND_Y = 66;
const CHAMELEON_ANCHOR = { x: 108, y: 100 } as const;
const CHAMELEON_DISTANCE = 46;
// How far a screen reader's swipe moves the hue.
const ACCESSIBILITY_STEP = 15;
const GRADIENT_ID = 'accent-band';

const thumbX = (hue: number): number => BAND_LEFT + THUMB_INSET + (hue / MAX_ACCENT_HUE) * THUMB_TRAVEL;

/**
 * The accent colour picker of Settings → Appearance (#256): a band of every hue, and the chameleon
 * standing on it, turned towards the chosen colour and catching it with its tongue. Dragging or
 * tapping along the band picks a hue; the chameleon takes the colour while the finger moves, and
 * the app takes it when the finger lets go.
 * @param props - Component props, see {@link AccentPickerProps}
 * @returns The picker
 */
const AccentPicker = ({ hue, onPick, accessibilityLabel, colorName, testID }: AccentPickerProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const [dragHue, setDragHue] = useState<number | null>(null);
    const widthRef = useRef(VIEW_WIDTH);
    const startXRef = useRef(0);
    const shownHueRef = useRef(DEFAULT_ACCENT_HUE);
    const onPickRef = useRef(onPick);
    onPickRef.current = onPick;

    const shownHue = dragHue ?? hue ?? DEFAULT_ACCENT_HUE;
    shownHueRef.current = shownHue;
    const pickedFill = deriveAccent(shownHue, isDarkMode).primary;

    // A touch at x points from the picker's left edge, as a hue.
    const hueAt = (x: number): number => {
        const viewX = (x / widthRef.current) * VIEW_WIDTH;
        return clampHue(((viewX - BAND_LEFT - THUMB_INSET) / THUMB_TRAVEL) * MAX_ACCENT_HUE);
    };

    const responder = useRef(PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        // A drag along the band must not turn into a scroll of the page.
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event: GestureResponderEvent) => {
            startXRef.current = event.nativeEvent.locationX;
            setDragHue(hueAt(startXRef.current));
        },
        onPanResponderMove: (_event, gesture) => setDragHue(hueAt(startXRef.current + gesture.dx)),
        onPanResponderRelease: (_event, gesture) => {
            setDragHue(null);
            onPickRef.current(hueAt(startXRef.current + gesture.dx));
        },
        onPanResponderTerminate: () => setDragHue(null),
    })).current;

    const handleLayout = (event: LayoutChangeEvent): void => {
        widthRef.current = event.nativeEvent.layout.width || VIEW_WIDTH;
    };

    const handleAccessibilityAction = (event: AccessibilityActionEvent): void => {
        const direction = event.nativeEvent.actionName === 'increment' ? 1 : -1;
        onPick(clampHue(shownHueRef.current + direction * ACCESSIBILITY_STEP));
    };

    // Where the chameleon stands: before the thumb, on the side with more room, facing it.
    const targetX = thumbX(shownHue);
    const facing = targetX < VIEW_WIDTH / 2 ? -1 : 1;
    const standX = targetX - facing * CHAMELEON_DISTANCE;
    const mouthX = standX + facing * (CHAMELEON_MOUTH.x - CHAMELEON_ANCHOR.x) * CHAMELEON_SCALE;
    const mouthY = CHAMELEON_GROUND_Y + (CHAMELEON_MOUTH.y - CHAMELEON_ANCHOR.y) * CHAMELEON_SCALE;
    const placement = `translate(${standX.toFixed(1)} ${CHAMELEON_GROUND_Y}) scale(${facing * CHAMELEON_SCALE} ${CHAMELEON_SCALE}) translate(${-CHAMELEON_ANCHOR.x} ${-CHAMELEON_ANCHOR.y})`;

    const stops: ReactElement[] = [];
    for (let index = 0; index < STOP_COUNT; index++) {
        const stopHue = (index * STOP_HUE_STEP) % 360;
        stops.push(<Stop key={index} offset={index / (STOP_COUNT - 1)} stopColor={deriveAccent(stopHue, isDarkMode).primary} />);
    }

    return (
        <View
            style={styles.box}
            onLayout={handleLayout}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={accessibilityLabel}
            accessibilityValue={{ text: colorName(accentName(shownHue)) }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={handleAccessibilityAction}
            testID={testID}
        >
            <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}>
                <Defs>
                    <LinearGradient id={GRADIENT_ID} x1="0" y1="0" x2="1" y2="0">{stops}</LinearGradient>
                </Defs>
                <Rect x={BAND_LEFT} y={BAND_TOP} width={BAND_WIDTH} height={BAND_HEIGHT} rx={BAND_HEIGHT / 2} fill={`url(#${GRADIENT_ID})`} />
                <Rect x={BAND_LEFT} y={BAND_TOP} width={BAND_WIDTH} height={BAND_HEIGHT} rx={BAND_HEIGHT / 2} fill="none" stroke={colors.edge} strokeWidth={SMALL_EDGE_WIDTH} />
                <G transform={placement}>
                    <Chameleon color={pickedFill} pose="catch" />
                </G>
                {/* The ring on the chosen colour, the tongue reaching it and the sticky tip holding the colour */}
                <Circle cx={targetX} cy={THUMB_Y} r={RING_RADIUS} fill="none" stroke={WHITE} strokeWidth={RING_WIDTH} />
                <Path d={`M${mouthX.toFixed(1)} ${mouthY.toFixed(1)} L ${targetX.toFixed(1)} ${THUMB_Y}`} stroke={TONGUE} strokeWidth={TONGUE_WIDTH} strokeLinecap="round" />
                <Circle cx={targetX} cy={THUMB_Y} r={TIP_RADIUS} fill={pickedFill} stroke={TONGUE} strokeWidth={TIP_EDGE_WIDTH} />
            </Svg>
            {/* An empty layer on top takes the touches, so their position is measured from the picker's edge */}
            <View style={StyleSheet.absoluteFill} {...responder.panHandlers} testID={testID ? `${testID}-band` : undefined} />
        </View>
    );
};

const styles = StyleSheet.create({
    box: {
        width: '100%',
        aspectRatio: VIEW_WIDTH / VIEW_HEIGHT,
    },
});

export default AccentPicker;
