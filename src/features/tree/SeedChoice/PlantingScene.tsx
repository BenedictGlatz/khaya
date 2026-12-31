import React, { useEffect, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import Svg, { G, Path, SvgXml } from 'react-native-svg';
import type { TreeSeed } from '@core/tree';
import choice from '../data/seedChoice.generated.json';
import type { StageData } from '../data/treeData.types';
import { liftOfStage, placeStage, stageSizes } from '../engine/layout';
import type { Box, ChoiceRoom } from './choiceLayout';
import { FALL_MS, follow, groundAway, seedFall, skyComes } from './choiceMotion';
import { SEED_WORLDS } from './seedWorlds';

/** Props of {@link PlantingScene}. */
export interface PlantingSceneProps {
    room: ChoiceRoom;
    bottomSpace: number;
    seed: TreeSeed;
    /** The stages of its tree: the seed falls exactly where the tree's first picture has it. */
    stages: Record<string, StageData>;
    from: Box;
    isCalm: boolean;
    /** Whether the tree stands behind this scene, ready to be seen. */
    isTreeReady: boolean;
    /** The scene hides everything behind it: what was there before can go. */
    onCovered: () => void;
    /** The seed lies in the ground, and this scene has faded away. */
    onDone: () => void;
}

const HEADER_TOP = 14;
const CALM_MS = 350;
const FADE_MS = 500;
// Should the tree not come, for lack of a connection, its own message has to be seen.
const WAIT_FOR_TREE_MS = 4000;
const GROUND_TOP = 168;
const GROUND_LAYER = 46;
const GROUND = 'M-400 7Q-200 19 0 2C83 -5 143 8 230 5C317 2 377 -6 460 0Q660 14 860 4V2000H-400z';
const PLATE_WIDTH = 160;

/**
 * The seed is planted: the sky of its world comes, the ground rises, and the seed falls to the place it has in the
 * tree's first stage. Then the scene fades and the tree is there.
 * @param props - Component props, see {@link PlantingSceneProps}
 * @returns The scene
 */
const PlantingScene = ({ room, bottomSpace, seed, stages, from, isCalm, isTreeReady, onCovered, onDone }: PlantingSceneProps): ReactElement | null => {
    const [clock] = useState(() => new Animated.Value(0));
    const [opacity] = useState(() => new Animated.Value(1));
    const [hasFallen, setHasFallen] = useState(false);
    const [waitedLong, setWaitedLong] = useState(false);

    useEffect(() => {
        const duration = isCalm ? CALM_MS : FALL_MS;
        const fall = Animated.timing(clock, { toValue: duration, duration, easing: Easing.linear, useNativeDriver: false });
        fall.start(({ finished }) => {
            if (!finished) return;
            setHasFallen(true);
            onCovered();
        });
        const timer = setTimeout(() => setWaitedLong(true), duration + WAIT_FOR_TREE_MS);
        return () => {
            fall.stop();
            clearTimeout(timer);
        };
    }, [clock, isCalm, onCovered]);
    useEffect(() => {
        if (!hasFallen || !(isTreeReady || waitedLong)) return undefined;
        const fade = Animated.timing(opacity, { toValue: 0, duration: FADE_MS, useNativeDriver: false });
        fade.start(({ finished }) => { if (finished) onDone(); });
        return () => fade.stop();
    }, [hasFallen, isTreeReady, waitedLong, opacity, onDone]);

    const world = SEED_WORLDS[seed];
    const data = stages[1];
    const scene = useMemo(() => {
        if (!data) return null;
        const frame = { width: room.width, height: room.height, headerTop: HEADER_TOP + room.top };
        const { scale, x, y } = placeStage(data, frame);
        const sizes = stageSizes(stages, frame);
        const size = sizes[1]?.[0] ?? 1;
        const top = y - liftOfStage(data, 1, scale, sizes);
        // The tree's picture, and the seed in it, is as large as at the very beginning; it grows from its foot.
        const footX = x + data.foot[0] * scale;
        const footY = top + data.foot[1] * scale;
        const seedX = footX + (world.lies[0] - data.foot[0]) * scale * size;
        const seedY = footY + (world.lies[1] - data.foot[1]) * scale * size;
        const width = world.lies[2] * scale * size;
        const groundY = top + GROUND_TOP * scale;
        const plate = from.width / PLATE_WIDTH;
        const [bareX, bareY, bareWidth] = world.onPlate;
        const start = {
            x: from.x + (bareX + bareWidth / 2) * plate - seedX, y: from.y + (bareY + bareWidth / 2) * plate - seedY, size: (bareWidth * plate) / width,
        };
        const fall = seedFall(start, Math.max(width * 0.58, groundY - width * 0.75) - seedY);
        const whole: [number, number] = [0, FALL_MS];
        const full = room.height + bottomSpace;
        return {
            groundY, groundScale: scale, groundX: x, height: full,
            seedBox: { left: seedX - width / 2, top: seedY - width / 2, width, height: width },
            sky: follow(clock, [0, isCalm ? CALM_MS : 700], (time) => (isCalm ? time / CALM_MS : skyComes(time))),
            ground: follow(clock, whole, (time) => (isCalm ? 0 : (full - groundY) * groundAway(time))),
            fall: isCalm ? [] : [
                { translateX: follow(clock, whole, fall.x) }, { translateY: follow(clock, whole, fall.y) },
                { scaleX: follow(clock, whole, fall.wide) }, { scaleY: follow(clock, whole, fall.high) },
            ],
        };
    }, [data, stages, room, bottomSpace, world, from, isCalm, clock]);
    if (!scene) return null;

    return (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity }]} pointerEvents="none" testID="planting">
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: world.sky, opacity: scene.sky }]} />
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: isCalm ? scene.sky : 1, transform: [{ translateY: scene.ground }] }]}>
                <Svg width={room.width} height={scene.height}>
                    {world.ground.map((color, index) => (
                        <G key={color} transform={`translate(${scene.groundX} ${scene.groundY + GROUND_LAYER * index * scene.groundScale}) scale(${scene.groundScale})`}>
                            <Path d={GROUND} fill={color} />
                        </G>
                    ))}
                </Svg>
            </Animated.View>
            <Animated.View style={[styles.seed, scene.seedBox, { opacity: isCalm ? scene.sky : 1, transform: scene.fall }]}>
                <SvgXml xml={choice.seeds[seed].bare} width="100%" height="100%" />
            </Animated.View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    seed: { position: 'absolute' },
});

export default PlantingScene;
