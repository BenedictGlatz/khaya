import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import type { PyramidColors } from '@theme/pyramidColors';
import { FONT_FAMILY } from '@theme/typography';
import { SEED_WORLDS } from '../SeedChoice/seedWorlds';
import { groundPath, halfAt, piecePath, pointAt, wavePath } from './cone';
import type { Cone } from './cone';
import FilledPiece from './FilledPiece';
import { FOUNDATION_HEIGHT, SAG_ROOM } from './pyramidLayout';
import { WORD_SIZE, Word } from './PyramidWords';
import { useSvgId } from './useSvgId';

// The ground of the lantern tree's world. Its layers begin this far below the top of the blocks, and reach a little further up.
const GROUND = SEED_WORLDS.lantern.ground;
const GROUND_STARTS = [24, 60, 94] as const;
const GROUND_ROOM = 10;
// How much of it is seen under the blocks.
const GROUND_BELOW = 46;
const BOTTOM_ROOM = 20;

const BLOCK_GAP = 2.5;
// Badge and words, from a block's top. The one in the middle hangs lower, as the line above it does.
const BADGE_Y = 23;
const NAME_Y = 53;
const NOTE_Y = 69;
const WORDS_MIDDLE = 41;
const OUTER_DROP = 7;
const MIDDLE_DROP = 10;

const BADGE_RADIUS = 11.5;
const OPEN_BADGE_RADIUS = 13;
const MARK_WIDTH = 2.7;
const TICK = 'M-4.6 0.3L-1.4 3.5L4.7 -3.2';
const CROSS = 'M-3.8 -3.8L3.8 3.8M3.8 -3.8L-3.8 3.8';
const MINUS = 'M-4.6 0H4.6';
const DROP = 'M0 -7.5C2.8 -3.8 5 -1.4 5 1.8A5 5 0 0 1 -5 1.8C-5 -1.4 -2.8 -3.8 0 -7.5Z';

const WATER_TOP = 4;
const WATER_BOTTOM = 6;
const SURFACE_WIDTH = 2;

/** A block of the foundation. */
export interface FoundationBlock {
    key: 'smokeFree' | 'alcohol' | 'water';
    name: string;
    note: string;
    /** What it leaves of the points, 0 to 1. */
    share: number;
}

/** Props of {@link PyramidFoundation}. */
export interface PyramidFoundationProps {
    /** The width of the sheet. */
    width: number;
    cone: Cone;
    /** The height it begins at. */
    y: number;
    blocks: readonly FoundationBlock[];
    palette: PyramidColors;
    /** What the device keeps free at its lower edge; the ground fills it. */
    bottomInset: number;
}

interface BlockProps extends FoundationBlock {
    index: number;
    count: number;
    cone: Cone;
    y: number;
    palette: PyramidColors;
}

// A tick on a light disc, or on an amber one what is open: a drop for water to drink, a minus or a cross for what took points.
const Badge = ({ x, y, blockKey, share, palette }: { x: number; y: number; blockKey: FoundationBlock['key']; share: number; palette: PyramidColors }): ReactElement => {
    const isWhole = share >= 1;
    const mark = isWhole ? TICK : share > 0 ? MINUS : CROSS;
    return (
        <G transform={`translate(${x} ${y})`}>
            <Circle r={isWhole ? BADGE_RADIUS : OPEN_BADGE_RADIUS} fill={isWhole ? palette.badge : palette.badgeOpen} />
            {!isWhole && blockKey === 'water' ? <Path d={DROP} fill={palette.onEarth} />
                : <Path d={mark} fill="none" stroke={palette.onEarth} strokeWidth={MARK_WIDTH} strokeLinecap="round" strokeLinejoin="round" />}
        </G>
    );
};

// The water block while it is not full: it fills from below like a vessel.
const WaterPool = ({ path, left, right, y, share, palette }: { path: string; left: number; right: number; y: number; share: number; palette: PyramidColors }): ReactElement => {
    const { id, url } = useSvgId('pool');
    const bottom = y + FOUNDATION_HEIGHT + WATER_BOTTOM;
    const surface = bottom - (bottom - y - WATER_TOP) * share;
    const wave = wavePath(left, right, surface);
    return (
        <>
            <Defs><ClipPath id={id('shape')}><Path d={path} /></ClipPath></Defs>
            <G clipPath={url('shape')}>
                <Path d={path} fill={palette.glass} />
                {share > 0 ? <Path d={`${wave}V${bottom + SAG_ROOM}H${left}Z`} fill={palette.water} /> : null}
                {share > 0 ? <Path d={wave} fill="none" stroke={palette.gleam} strokeWidth={SURFACE_WIDTH} /> : null}
            </G>
        </>
    );
};

const Block = ({ name, note, share, index, count, cone, y, palette, ...block }: BlockProps & { blockKey: FoundationBlock['key'] }): ReactElement => {
    const from = index / count;
    const to = (index + 1) / count;
    const lower = y + FOUNDATION_HEIGHT;
    const path = piecePath(cone, y, lower, { from, to, gap: BLOCK_GAP });
    const middle = pointAt(cone, (from + to) / 2, y + WORDS_MIDDLE)[0];
    const drop = y + (index > 0 && index < count - 1 ? MIDDLE_DROP : OUTER_DROP);
    const words = (color: string): ReactElement => (
        <>
            <Word x={middle} y={drop + NAME_Y} size={WORD_SIZE.block} color={color}>{name}</Word>
            <Word x={middle} y={drop + NOTE_Y} size={WORD_SIZE.blockNote} font={FONT_FAMILY.body700} color={color}>{note}</Word>
        </>
    );
    const isWater = block.blockKey === 'water';
    return (
        <>
            {isWater && share < 1 ? (
                <>
                    <WaterPool path={path} left={pointAt(cone, from, lower)[0]} right={pointAt(cone, to, lower)[0]} y={y} share={share} palette={palette} />
                    {words(palette.onEarth)}
                </>
            ) : (
                <FilledPiece
                    cone={cone} path={path} upper={y} lower={lower} share={share} from={from} to={to} fill={isWater ? palette.water : palette.clay} rest={palette.clayRest}
                    onFill={palette.onEarth} onRest={palette.onClayRest} lipOpacity={palette.lipOpacity} words={words}
                />
            )}
            <Badge x={middle} y={drop + BADGE_Y} blockKey={block.blockKey} share={share} palette={palette} />
        </>
    );
};

/**
 * What carries the points: blocks of clay and one of water, standing in the ground, which is the sheet's lower edge.
 * @param props - Component props, see {@link PyramidFoundationProps}
 * @returns The foundation
 */
const PyramidFoundation = ({ width, cone, y, blocks, palette, bottomInset }: PyramidFoundationProps): ReactElement => {
    const height = FOUNDATION_HEIGHT + Math.max(GROUND_BELOW, bottomInset + BOTTOM_ROOM);
    const groundTop = GROUND_STARTS[0] - GROUND_ROOM;
    const left = cone.centre - width / 2;
    const half = halfAt(cone, y + FOUNDATION_HEIGHT);
    return (
        <View style={{ height }}>
            <View aria-hidden style={[styles.drawing, { top: groundTop }]}>
                <Svg width={width} height={height - groundTop} viewBox={`0 ${groundTop} ${width} ${height - groundTop}`}>
                    {GROUND_STARTS.map((start, index) => <Path key={start} d={groundPath(width, start, height)} fill={GROUND[index]} />)}
                </Svg>
            </View>
            <View aria-hidden style={styles.drawing}>
                <Svg width={width} height={FOUNDATION_HEIGHT + SAG_ROOM} viewBox={`${left} ${y} ${width} ${FOUNDATION_HEIGHT + SAG_ROOM}`}>
                    {blocks.map(({ key, ...block }, index) => <Block key={key} blockKey={key} {...block} index={index} count={blocks.length} cone={cone} y={y} palette={palette} />)}
                </Svg>
            </View>
            <View style={[styles.labels, { width: 2 * half }]}>
                {blocks.map(({ key, name, note }) => <View key={key} style={styles.label} accessible role="img" accessibilityLabel={`${name}, ${note}`} testID={`pyramid-${key}`} />)}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    drawing: { position: 'absolute', top: 0, left: 0, pointerEvents: 'none' },
    labels: { flexDirection: 'row', alignSelf: 'center', height: FOUNDATION_HEIGHT },
    label: { flex: 1 },
});

export default PyramidFoundation;
