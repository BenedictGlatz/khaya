import React, { useMemo } from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import openSack from '../data/openSack.generated.json';

/** Props of {@link OpenSack}. */
export interface OpenSackProps {
    /** 0 freshly opened, 1 slumped at rest; a little beyond both while the cloth springs. */
    slump: number;
    /** How bright the light in it is. */
    light: Animated.AnimatedInterpolation<number> | number;
}

const NUMBER = /(\d+(?:\.\d+)?)/;
/** A drawing taken apart at its numbers, in both postures. */
interface Layer {
    fresh: string[];
    slumped: string[];
}
const LAYERS: Layer[] = openSack.fresh.map((fresh, index) => ({ fresh: fresh.split(NUMBER), slumped: (openSack.slumped[index] ?? fresh).split(NUMBER) }));
// The second layer is the seeds' light inside, the last one the light on the rim.
const LIGHTS = [1, 3];

// The drawing between the two postures: every number that differs goes the same share of its way.
const drawingAt = ({ fresh, slumped }: Layer, slump: number): string => fresh.map((piece, index) => {
    const other = slumped[index] ?? piece;
    if (index % 2 === 0 || piece === other) return piece;
    return String(Math.round((Number(piece) + (Number(other) - Number(piece)) * slump) * 10) / 10);
}).join('');

/**
 * The opened sack. It is the one drawing of the seed choice that can be exchanged: another draft only needs
 * another `openSack.generated.json` (scripts/tree/exportSeedChoice.js), as long as it has the same two postures and layers.
 * @param props - Component props, see {@link OpenSackProps}
 * @returns The sack, filling its parent
 */
const OpenSack = ({ slump, light }: OpenSackProps): ReactElement => {
    const drawings = useMemo(() => LAYERS.map((layer) => drawingAt(layer, slump)), [slump]);
    return (
        <>
            {drawings.map((xml, index) => (
                <Animated.View key={index} style={[StyleSheet.absoluteFill, LIGHTS.includes(index) && { opacity: light }]}>
                    <SvgXml xml={xml} width="100%" height="100%" />
                </Animated.View>
            ))}
        </>
    );
};

export default OpenSack;
