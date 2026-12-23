import React, { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import type { AccessibilityActionEvent, GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { tapFeedback } from '@core/haptics';
import HapticDrag from '@shared/HapticDrag';
import { useTheme } from '@theme/ThemeContext';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { DEFAULT_ACCENT_HUE, MAX_ACCENT_HUE, accentName, clampHue, deriveAccent } from '@theme/accent';
import type { AccentName } from '@theme/accent';
import { TONGUE, WHITE, chameleonTones } from '@shared/Chameleon';
import { WALK_SCALE, walkPose } from './chameleonWalk';
import { rigLean, rigMouth, rigShapes } from '@shared/Chameleon';
import { useChameleonWalk } from './useChameleonWalk';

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
// The sticky tip grows from this size in the mouth by this much on the colour.
const TIP_RADIUS_IN = 3.5;
const TIP_RADIUS_GROWTH = 6.5;
const RING_WIDTH = 3;
const TONGUE_WIDTH = 3.6;
// Stretched as far as it goes, the tongue is this much thinner.
const TONGUE_THINS = 1.2;
const TIP_EDGE_WIDTH = 4;
// The band shows the accent of every 30° of hue.
const STOP_COUNT = 13;
const STOP_HUE_STEP = 30;
// The chameleon stands with its feet on the band, placed by its turning axis; the tongue leaves the
// mouth this far inside its tip, in the figure's own units.
const CHAMELEON_GROUND_Y = 66;
const TONGUE_ROOT_INSET = 2;
// A tongue less out than this is in.
const TONGUE_SHOWN_FROM = 0.02;
// How far a screen reader's swipe moves the hue.
const ACCESSIBILITY_STEP = 15;
const GRADIENT_ID = 'accent-band';

const thumbX = (hue: number): number => BAND_LEFT + THUMB_INSET + (hue / MAX_ACCENT_HUE) * THUMB_TRAVEL;

/**
 * The accent colour picker of Settings → Appearance (#256): a band of every hue, and the chameleon
 * standing on it, turned towards the chosen colour and catching it with its tongue. Dragging or
 * tapping along the band picks a hue; the chameleon's tongue stretches after it, the chameleon turns
 * round and walks along once it is out of reach (`chameleonWalk.ts`), hurrying when the tongue pulls it, and its skin takes the colour
 * once the tongue has caught it. The app takes the colour when the finger lets go.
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
            tapFeedback();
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

    // Where the chameleon is on its way to the thumb and how it stands (`chameleonWalk.ts`), drawn
    // looking right and mirrored when it looks left. Its skin keeps the old colour until it has
    // caught the new one; ring, tip and the app take the new colour at once.
    const targetX = thumbX(shownHue);
    const { state, skin } = useChameleonWalk(targetX, pickedFill);
    const pose = walkPose(state);
    const shapes = rigShapes(pose, chameleonTones(skin));
    const placement = `translate(${state.x.toFixed(2)} ${CHAMELEON_GROUND_Y}) scale(${WALK_SCALE * state.facing}, ${WALK_SCALE}) ${rigLean(pose.strain)}`;
    // The tongue runs from inside the mouth straight towards the colour, as far as it is out.
    const mouth = rigMouth(pose);
    const mouthX = state.x + state.facing * (mouth.x - TONGUE_ROOT_INSET) * WALK_SCALE;
    const mouthY = CHAMELEON_GROUND_Y + mouth.y * WALK_SCALE;
    const tipX = mouthX + (state.tongueX - mouthX) * state.tongue;
    const tipY = mouthY + (THUMB_Y - mouthY) * state.tongue;
    const showsTongue = state.tongue > TONGUE_SHOWN_FROM;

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
            {/* The leaf swings a little above the box while it walks: drawn past its edge, into the card's padding. */}
            <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} style={styles.overflowVisible}>
                <Defs>
                    <LinearGradient id={GRADIENT_ID} x1="0" y1="0" x2="1" y2="0">{stops}</LinearGradient>
                </Defs>
                <Rect x={BAND_LEFT} y={BAND_TOP} width={BAND_WIDTH} height={BAND_HEIGHT} rx={BAND_HEIGHT / 2} fill={`url(#${GRADIENT_ID})`} />
                <Rect x={BAND_LEFT} y={BAND_TOP} width={BAND_WIDTH} height={BAND_HEIGHT} rx={BAND_HEIGHT / 2} fill="none" stroke={colors.edge} strokeWidth={SMALL_EDGE_WIDTH} />
                <G transform={placement} testID="accent-chameleon">
                    {shapes.map((shape, index) => (
                        <Path
                            key={index}
                            d={shape.d}
                            fill={shape.fill}
                            stroke={shape.stroke}
                            strokeWidth={shape.strokeWidth}
                            transform={`translate(0 ${shape.offsetY.toFixed(2)})`}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    ))}
                </G>
                {/* The ring on the chosen colour, the tongue reaching it and the sticky tip holding the colour */}
                <Circle cx={targetX} cy={THUMB_Y} r={RING_RADIUS} fill="none" stroke={WHITE} strokeWidth={RING_WIDTH} />
                {showsTongue ? (
                    <>
                        <Path d={`M${mouthX.toFixed(1)} ${mouthY.toFixed(1)} L ${tipX.toFixed(1)} ${tipY.toFixed(1)}`} stroke={TONGUE} strokeWidth={TONGUE_WIDTH - TONGUE_THINS * pose.strain} strokeLinecap="round" />
                        <Circle cx={tipX} cy={tipY} r={TIP_RADIUS_IN + TIP_RADIUS_GROWTH * state.tongue} fill={pickedFill} stroke={TONGUE} strokeWidth={TIP_EDGE_WIDTH} />
                    </>
                ) : null}
            </Svg>
            {/* An empty layer on top takes the touches, so their position is measured from the picker's edge */}
            <View style={StyleSheet.absoluteFill} {...responder.panHandlers} testID={testID ? `${testID}-band` : undefined}>
                <HapticDrag />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    box: {
        width: '100%',
        aspectRatio: VIEW_WIDTH / VIEW_HEIGHT,
    },
    overflowVisible: {
        overflow: 'visible',
    },
});

export default AccentPicker;
