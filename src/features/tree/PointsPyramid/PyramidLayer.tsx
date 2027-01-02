import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { useReducedMotion } from '@shared/useReducedMotion';
import type { PyramidColors } from '@theme/pyramidColors';
import { FONT_FAMILY } from '@theme/typography';
import { halfAt, piecePath, sagAt } from './cone';
import type { Cone } from './cone';
import FilledPiece from './FilledPiece';
import PyramidDrawer from './PyramidDrawer';
import type { DrawerRow } from './PyramidDrawer';
import { LAYER_GAP, SAG_ROOM, drawerLayout } from './pyramidLayout';
import type { PlacedLayer } from './pyramidLayout';
import { WORD_SIZE, Word } from './PyramidWords';

const OPENING_MS = 320;
// The two lines stand around the middle of the band, which hangs down with it.
const NAME_RISE = 4;
const VALUE_DROP = 13;

/** Props of {@link PyramidLayer}. */
export interface PyramidLayerProps {
    /** The width of the sheet. */
    width: number;
    cone: Cone;
    place: PlacedLayer;
    name: string;
    /** 32 of 40. */
    value: string;
    /** How much of it is filled, 0 to 1. */
    share: number;
    rows: readonly DrawerRow[];
    fill: string;
    rest: string;
    /** The tone of its rows. */
    rowFill: string;
    palette: PyramidColors;
    textColor: string;
    isOpen: boolean;
    onToggle: () => void;
}

/**
 * A layer of the points pyramid. A tap pulls a drawer out from under it with what it consists of, and everything below makes room.
 * @param props - Component props, see {@link PyramidLayerProps}
 * @returns The layer
 */
const PyramidLayer = ({ width, cone, place, name, value, share, rows, fill, rest, rowFill, palette, textColor, isOpen, onToggle }: PyramidLayerProps): ReactElement => {
    const { key, y, height } = place;
    const lower = y + height;
    const reducedMotion = useReducedMotion();
    const [opening] = useState(() => new Animated.Value(0));
    // The drawer stays until it is closed, so that it can slide back.
    const [hasDrawer, setHasDrawer] = useState(false);
    if (isOpen && !hasDrawer) setHasDrawer(true);
    const wasOpen = useRef(false);
    useEffect(() => {
        if (wasOpen.current === isOpen) return;
        wasOpen.current = isOpen;
        Animated.timing(opening, { toValue: isOpen ? 1 : 0, duration: reducedMotion ? 0 : OPENING_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: false })
            .start(({ finished }) => { if (finished && !isOpen) setHasDrawer(false); });
    }, [isOpen, opening, reducedMotion]);

    const drawer = drawerLayout(cone, lower, rows.length);
    // Behind a wide layer the drawer reaches up; what slides is cut off where it begins.
    const above = Math.max(0, -drawer.trayTop);
    const grow = (from: number, to: number): Animated.AnimatedInterpolation<number> => opening.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
    const half = halfAt(cone, lower);
    // The pressable is as wide as the layer; its drawing reaches a little below it.
    const left = Math.floor(cone.centre - half);
    const layerWidth = Math.ceil(cone.centre + half) - left;
    const middle = y + height / 2 + sagAt(cone, y + height / 2);
    const words = (color: string): ReactElement => (
        <>
            <Word x={cone.centre} y={middle - NAME_RISE} size={WORD_SIZE.layer} color={color}>{name}</Word>
            <Word x={cone.centre} y={middle + VALUE_DROP} size={WORD_SIZE.value} font={FONT_FAMILY.body700} color={color}>{value}</Word>
        </>
    );
    return (
        <View>
            {hasDrawer ? (
                <Animated.View style={[styles.window, { top: height - above, height: grow(above, above + drawer.height + SAG_ROOM) }]}>
                    <Animated.View style={{ transform: [{ translateY: grow(-drawer.height - SAG_ROOM, 0) }] }}>
                        <PyramidDrawer layout={drawer} width={width} rows={rows} fill={rowFill} palette={palette} textColor={textColor} />
                    </Animated.View>
                </Animated.View>
            ) : null}
            <Pressable
                onPress={onToggle} accessibilityRole="button" accessibilityLabel={`${name}, ${value}`} aria-expanded={isOpen}
                style={[styles.layer, { width: layerWidth, height }]} testID={`pyramid-${key}`}
            >
                <View aria-hidden style={styles.drawing}>
                    <Svg width={layerWidth} height={height + SAG_ROOM} viewBox={`${left} ${y} ${layerWidth} ${height + SAG_ROOM}`}>
                        <FilledPiece
                            cone={cone} path={piecePath(cone, y, lower)} upper={y} lower={lower} share={share}
                            fill={fill} rest={rest} onFill={palette.onFill} onRest={textColor} lipOpacity={palette.lipOpacity} words={words}
                        />
                    </Svg>
                </View>
            </Pressable>
            <Animated.View style={{ height: grow(LAYER_GAP, LAYER_GAP + drawer.height) }} />
        </View>
    );
};

const styles = StyleSheet.create({
    window: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
    layer: { alignSelf: 'center' },
    drawing: { position: 'absolute', top: 0, left: 0, pointerEvents: 'none' },
});

export default PyramidLayer;
