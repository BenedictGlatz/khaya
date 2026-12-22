import React from 'react';
import type { ReactElement } from 'react';
import { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import { chameleonTones } from '@shared/Chameleon';
import { mixColors } from '@theme/colorMix';
import type { ThemeColors } from '@theme/colors';
import { BRANCH_LEAVES, BRANCH_SHAPE, BRANCH_UNDERSIDE, TWIG_AT, TWIG_SHAPE } from '@features/dashboard/phaseBranchArt';
import type { BranchFill } from '@features/dashboard/phaseBranch';

const FILL_ID = 'phase-branch-fill';
// What lies ahead is drawn quieter: shaded with this ink, its leaves a little brown.
const INK = '#1E1C18';
const SHADE_SHARE = 0.18;
const QUIET_LEAF_SHARE = 0.3;
// A leaf wakes up once the way has passed its stalk.
const PAST_STALK = 3;
// The bud at the tip of the branch, and the flower it opens into: five petals evenly round its middle.
const BUD = { x: 304.5, y: 75.5, radius: 6.5, centre: 2.6 } as const;
const BUD_CENTRE = '#FFF6D6';
const FLOWER = { x: 303.5, y: 75, centre: 4.5 } as const;
const PETAL_RADIUS = 6.2;
const PETALS = [{ x: 303.5, y: 67.6 }, { x: 310.5, y: 72.7 }, { x: 307.8, y: 81 }, { x: 299.2, y: 81 }, { x: 296.5, y: 72.7 }] as const;
const FLOWER_CENTRE = '#FFD166';

/** Props of {@link PhaseBranch}. */
export interface PhaseBranchProps {
    colors: Pick<ThemeColors, 'primary' | 'branch' | 'leaf' | 'fat' | 'protein' | 'carbs'>;
    /** Where the coloured part ends. */
    fill: BranchFill;
    /** Whether the goal is reached: the bud is a flower then, with confetti. */
    isDone: boolean;
}

/**
 * The branch of the goal phase as an SVG group in its 311 × 100 box: brown ahead, in the accent as far
 * as the way is walked. Twig and leaves take the colour one after the other as the way passes them.
 * @param props - Component props, see {@link PhaseBranchProps}
 * @returns The group
 */
const PhaseBranch = ({ colors, fill, isDone }: PhaseBranchProps): ReactElement => {
    const tones = chameleonTones(colors.primary);
    const shaded = (color: string): string => mixColors(color, INK, SHADE_SHARE);
    const quietLeaf = mixColors(colors.leaf, colors.branch, QUIET_LEAF_SHARE);
    const isPast = (at: number): boolean => fill.x >= at;
    return (
        <G>
            <Defs>
                <ClipPath id={FILL_ID}>
                    <Path d={`M-5 0H${fill.x.toFixed(2)}V100H-5Z`} />
                    <Circle cx={fill.x} cy={fill.y} r={fill.radius + 0.2} />
                </ClipPath>
            </Defs>
            <Path d={TWIG_SHAPE} fill={isPast(TWIG_AT) ? tones.shade : shaded(colors.branch)} />
            {BRANCH_LEAVES.map((leaf) => {
                const isAwake = isPast(leaf.at + PAST_STALK);
                return (
                    <G key={leaf.at}>
                        {leaf.stalk ? <Path d={leaf.stalk} fill={isAwake ? tones.dark : colors.branch} /> : null}
                        <Path d={leaf.light} fill={isAwake ? tones.shade : quietLeaf} />
                        <Path d={leaf.dark} fill={isAwake ? tones.dark : shaded(quietLeaf)} />
                    </G>
                );
            })}
            <Path d={BRANCH_SHAPE} fill={colors.branch} />
            <Path d={BRANCH_UNDERSIDE} fill={shaded(colors.branch)} />
            <G clipPath={`url(#${FILL_ID})`}>
                <Path d={BRANCH_SHAPE} fill={tones.main} />
                <Path d={BRANCH_UNDERSIDE} fill={tones.shade} />
            </G>
            {isDone ? (
                <G>
                    {PETALS.map((petal) => <Circle key={petal.x} cx={petal.x} cy={petal.y} r={PETAL_RADIUS} fill={tones.main} />)}
                    <Circle cx={FLOWER.x} cy={FLOWER.y} r={FLOWER.centre} fill={FLOWER_CENTRE} />
                    <Circle cx={263} cy={15} r={2.4} fill={colors.fat} />
                    <Circle cx={306} cy={17} r={2.2} fill={colors.protein} />
                    <Circle cx={283} cy={8} r={2.2} fill={colors.carbs} />
                    <Circle cx={219} cy={28} r={2} fill={colors.fat} />
                </G>
            ) : (
                <G>
                    <Circle cx={BUD.x} cy={BUD.y} r={BUD.radius} fill={tones.main} />
                    <Circle cx={BUD.x} cy={BUD.y} r={BUD.centre} fill={BUD_CENTRE} />
                </G>
            )}
        </G>
    );
};

export default PhaseBranch;
