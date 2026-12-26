import React from 'react';
import type { ReactElement } from 'react';
import { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { chameleonTones } from '@shared/Chameleon';
import { armPath } from './armShape';
import { BRANCH, BRANCH_LEAVES, FOLIAGE, LEAF, MOON, PEEKING_CHAMELEON, PEEKING_EYE, TRUNK_X, TWIG, TWIG_LEAVES } from './treeShapes';
import type { LeafPlace, TrunkShape } from './treeShapes';
import type { TreeColors } from './treeColors';
import type { ChameleonReach } from './treeMotion';
import { BARK_SLIDE } from './treeMotion';

// Turns something about the middle of the trunk: 1 as drawn, 0 edge on.
const turned = (scale: number): string => `translate(${TRUNK_X} 0) scale(${scale.toFixed(4)} 1) translate(${-TRUNK_X} 0)`;

/** Colours of everything on the tree. */
export interface TreePaint {
    tree: TreeColors;
    /** The accent, which the leaves, the chameleon and the next hole take. */
    accent: string;
}

const Leaves = ({ places, size, accent }: { places: readonly LeafPlace[]; size: number; accent: string }): ReactElement => (
    <G>
        {places.map(({ x, y, turn, size: length }) => (
            <G key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${Math.max(0.001, length * size).toFixed(3)})`}>
                <Path d={LEAF.whole} fill={accent} />
                <Path d={LEAF.half} fill={chameleonTones(accent).shade} />
            </G>
        ))}
    </G>
);

/** Props of {@link Branch} and {@link Twig}. */
export interface GrowthProps {
    /** The middle of its row. */
    y: number;
    /** 1 in full, 0 turned away or not grown yet. */
    scale: number;
    /** The size of its leaves, 1 in full. */
    leaves?: number;
    opacity?: number;
    paint: TreePaint;
}

/**
 * The branch of a training done today, to the right in front of the tree. Drawn before the trunk.
 * @param props - Component props, see {@link GrowthProps}
 * @returns The branch with its leaves
 */
export const Branch = ({ y, scale, leaves = 1, paint }: GrowthProps): ReactElement => (
    <G transform={`translate(0 ${y})`}>
        <G transform={turned(scale)}>
            <Path d={BRANCH.wood} fill={paint.tree.wood} />
            <Path d={BRANCH.shade} fill={paint.tree.woodShade} />
            <Leaves places={BRANCH_LEAVES} size={leaves} accent={paint.accent} />
        </G>
    </G>
);

/**
 * The twig of yesterday's training, to the left on the far side of the tree. Drawn before the trunk.
 * @param props - Component props, see {@link GrowthProps}
 * @returns The twig with its leaves
 */
export const Twig = ({ y, scale, opacity = 1, paint }: GrowthProps): ReactElement => (
    <G transform={`translate(0 ${y})`} opacity={opacity}>
        <G transform={turned(scale)}>
            <Path d={TWIG} fill={paint.tree.farWood} />
            <Leaves places={TWIG_LEAVES} size={1} accent={paint.accent} />
        </G>
    </G>
);

/**
 * The trunk with its marks.
 * @param props - Component props
 * @param props.shape - The trunk for the number of rows
 * @param props.bark - How far the marks went round, 0 to 1; 0 when it stands still
 * @param props.colors - The tree's colours
 * @returns The trunk
 */
export const Trunk = ({ shape, bark, colors }: { shape: TrunkShape; bark: number; colors: TreeColors }): ReactElement => (
    <G>
        <Defs><ClipPath id="training-tree-bark"><Path d={shape.bark} /></ClipPath></Defs>
        <Path d={shape.wood} fill={colors.wood} />
        <Path d={shape.shade} fill={colors.woodShade} />
        <G clipPath="url(#training-tree-bark)">
            <G transform={`translate(${(BARK_SLIDE * bark).toFixed(2)} 0)`}><Path d={shape.marks} fill={colors.woodShade} /></G>
            {bark > 0 ? <G transform={`translate(${(BARK_SLIDE * (bark - 1)).toFixed(2)} 0)`}><Path d={shape.marks} fill={colors.woodShade} /></G> : null}
        </G>
    </G>
);

// Half a point left of the trunk's middle, where the hole looks centred.
const HOLE_X = TRUNK_X - 0.5;
const HOLE = { radius: 15, nextRadius: 16.5, rim: 3.4, depth: 1 } as const;
const MOON_SCALE = 0.66;
const MOON_CENTER = { x: 11.6, y: 12.2 } as const;

/** Props of {@link Hole}. */
export interface HoleProps {
    y: number;
    isRest: boolean;
    /** How much it is the next training's, with a ring in the accent, 0 to 1. */
    next: number;
    opacity?: number;
    paint: TreePaint;
}

/**
 * A hole in the trunk: a training to do, or with a moon a rest day.
 * @param props - Component props, see {@link HoleProps}
 * @returns The hole
 */
export const Hole = ({ y, isRest, next, opacity = 1, paint: { tree, accent } }: HoleProps): ReactElement => {
    const inside = (radius: number, rim: string, rimOpacity: number): ReactElement => (
        <G opacity={rimOpacity}>
            <Circle cx={HOLE_X} cy={y} r={radius} fill={rim} />
            <Circle cx={HOLE_X} cy={y} r={radius - HOLE.rim} fill={tree.holeShade} />
            <Circle cx={HOLE_X + 0.4} cy={y + 1.1} r={radius - HOLE.rim - HOLE.depth} fill={tree.hole} />
        </G>
    );
    return (
        <G opacity={opacity}>
            {next < 1 ? inside(HOLE.radius, tree.rim, 1) : null}
            {next > 0 ? inside(HOLE.nextRadius, accent, next) : null}
            {isRest ? (
                <G transform={`translate(${HOLE_X - MOON_CENTER.x * MOON_SCALE} ${y - MOON_CENTER.y * MOON_SCALE}) scale(${MOON_SCALE})`}>
                    <Path d={MOON} fill={tree.moon} stroke={tree.moon} strokeWidth={1.8} strokeLinejoin="round" />
                </G>
            ) : null}
        </G>
    );
};

// Where the chameleon sits behind the trunk, relative to its row, and how far its two ends slide out.
const SEAT = { y: 36, scale: 0.76, tailX: 8, headX: 4 } as const;
const HIDDEN = { tail: 38, head: -54 } as const;
const SLEEPING_TILT = 9;
const EDGE_X = TRUNK_X + 21;
const ARM_Y = 7;

/** What the chameleon's eye is like. */
export type PeekingMood = keyof typeof PEEKING_EYE;

/** Props of {@link PeekingChameleon} and {@link HoldingArm}. */
export interface PeekingProps {
    y: number;
    reach: ChameleonReach;
    mood: PeekingMood;
    accent: string;
}

/**
 * The chameleon behind the trunk: its tail on the left, its head on the right. Drawn first of all.
 * @param props - Component props, see {@link PeekingProps}
 * @returns Its two ends
 */
export const PeekingChameleon = ({ y, reach, mood, accent }: PeekingProps): ReactElement | null => {
    if (reach.tail <= 0 && reach.head <= 0) return null;
    const tones = chameleonTones(accent);
    const tilt = mood === 'asleep' ? SLEEPING_TILT : 0;
    const slideOf = (end: 'tail' | 'head'): number => HIDDEN[end] * (1 - reach[end]);
    return (
        <G>
            <Defs>
                {/* Each end stays on its side of the trunk's middle. */}
                <ClipPath id="training-tree-left"><Rect x={-TRUNK_X} y={y - 120} width={TRUNK_X * 2} height={240} /></ClipPath>
                <ClipPath id="training-tree-right"><Rect x={TRUNK_X} y={y - 120} width={120} height={240} /></ClipPath>
            </Defs>
            <G clipPath="url(#training-tree-left)">
                <G transform={`translate(${(TRUNK_X + SEAT.tailX + slideOf('tail')).toFixed(2)} ${y + SEAT.y}) scale(${SEAT.scale})`}>
                    {PEEKING_CHAMELEON.tail.map(({ d, tone }) => <Path key={tone} d={d} fill={tones[tone]} />)}
                </G>
            </G>
            <G clipPath="url(#training-tree-right)">
                <G transform={`translate(${(TRUNK_X + SEAT.headX + slideOf('head')).toFixed(2)} ${y + SEAT.y}) scale(${SEAT.scale}) rotate(${tilt} 10 -40)`}>
                    {PEEKING_CHAMELEON.body.map(({ d, tone }) => <Path key={tone} d={d} fill={tones[tone]} />)}
                    {mood === 'awake'
                        ? <Path d={PEEKING_EYE.awake} fill={tones.ink} />
                        : <Path d={PEEKING_EYE[mood]} fill="none" stroke={tones.ink} strokeWidth={2.9} strokeLinecap="round" />}
                </G>
            </G>
        </G>
    );
};

/**
 * Its arm around the trunk's edge. Drawn after the holes, under the foliage.
 * @param props - Component props, see {@link PeekingProps}
 * @returns The arm
 */
export const HoldingArm = ({ y, reach, accent }: Omit<PeekingProps, 'mood'>): ReactElement | null =>
    (reach.arm > 0 ? <G transform={`translate(${EDGE_X} ${y + ARM_Y})`}><Path d={armPath(reach.arm)} fill={accent} /></G> : null);

/**
 * The foliage over the top edge of the card.
 * @param props - Component props
 * @param props.colors - The tree's colours
 * @returns Three layers, the front one lowest
 */
export const Foliage = ({ colors }: { colors: TreeColors }): ReactElement => (
    <G>
        <Path d={FOLIAGE.front} fill={colors.foliage.front} />
        <Path d={FOLIAGE.middle} fill={colors.foliage.middle} />
        <Path d={FOLIAGE.back} fill={colors.foliage.back} />
    </G>
);
