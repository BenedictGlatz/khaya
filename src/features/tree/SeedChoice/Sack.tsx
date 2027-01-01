import React, { memo } from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import type { TreeSeed } from '@core/tree';
import { TREE_SEEDS } from '@core/tree';
import sack from '../data/sack.generated.json';

/** How bright something is, on its own or by a clock. */
export type Brightness = Animated.AnimatedInterpolation<number> | number;

const NUMBER = /(-?\d+(?:\.\d+)?)/;
// Each layer taken apart at its numbers, tied and open. Back to front: the inner side, the front wall, the band, the loop.
const LAYERS = sack.layers.map(({ tied, open }) => ({ tied: tied.split(NUMBER), open: open.split(NUMBER) }));

// The drawing in between: every number that differs goes the same share of its way.
const drawingAt = (index: number, share: number): string => {
    const layer = LAYERS[index];
    if (!layer) return '';
    return layer.tied.map((piece, place) => {
        const other = layer.open[place] ?? piece;
        return place % 2 === 0 || piece === other ? piece : (Number(piece) + (Number(other) - Number(piece)) * share).toFixed(1);
    }).join('');
};

const Drawing = ({ xml, brightness = 1 }: { xml: string; brightness?: Brightness }): ReactElement => (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: brightness }]} pointerEvents="none">
        <SvgXml xml={xml} width="100%" height="100%" />
    </Animated.View>
);
// Drawn again only when its own share changes: the loop is long still while the neck springs.
const Layer = memo(({ index, share }: { index: number; share: number }): ReactElement => <Drawing xml={drawingAt(index, share)} />);

/** Props of {@link SackBack}. */
export interface SackBackProps {
    /** 0 tied, 1 open; a little beyond while the cloth springs. */
    neck: number;
    /** How strong the shadow is on the ground; full on the dark night of the seed choice. */
    shadow?: number;
}

/**
 * What of the sack lies behind the seeds as they rise: its shadow and its inner side.
 * @param props - Component props, see {@link SackBackProps}
 * @returns The drawing, filling its parent
 */
export const SackBack = ({ neck, shadow = 1 }: SackBackProps): ReactElement => (
    <>
        <Drawing xml={sack.shadow} brightness={shadow} />
        <Layer index={0} share={neck} />
    </>
);

/** Props of {@link SackFront}. */
export interface SackFrontProps extends Pick<SackBackProps, 'neck'> {
    /** How far the loop is open, 0 to 1. */
    loop: number;
    /** How bright each seed's light on the belly is. */
    lights: Readonly<Record<TreeSeed, Brightness>>;
}

/**
 * What of the sack hides the seeds as they rise: the front wall with their lights on it, the band and its loop.
 * @param props - Component props, see {@link SackFrontProps}
 * @returns The drawing, filling its parent
 */
export const SackFront = ({ neck, loop, lights }: SackFrontProps): ReactElement => (
    <>
        <Layer index={1} share={neck} />
        {TREE_SEEDS.map((seed) => <Drawing key={seed} xml={sack.lights[seed]} brightness={lights[seed]} />)}
        <Layer index={2} share={neck} />
        <Layer index={3} share={loop} />
    </>
);
