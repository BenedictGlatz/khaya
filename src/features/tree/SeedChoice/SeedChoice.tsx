import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import type { TreeSeed } from '@core/tree';
import { TREE_SEEDS } from '@core/tree';
import { useReducedMotion } from '@shared/useReducedMotion';
import { loadTree } from '../data/loadTree';
import type { LoadedTree } from '../data/loadTree';
import type { Box, ChoiceRoom } from './choiceLayout';
import { shuffled } from './choiceLayout';
import PlantingScene from './PlantingScene';
import SackScene from './SackScene';
import WorldScene from './WorldScene';

/** Props of {@link SeedChoice}. */
export interface SeedChoiceProps {
    /** Kept free at the bottom for the bottom bar, the safe area included. */
    bottomSpace: number;
    /** The status bar's height. */
    top: number;
    /** Whether the planted tree stands behind the choice, ready to be seen. */
    isTreeReady: boolean;
    /** Plants the seed for good; answers whether that worked. */
    onPlant: (seed: TreeSeed) => Promise<boolean>;
    /** The seed lies in the ground; the tree is needed now. */
    onFallen: () => void;
    /** The seed is in the ground and the choice has faded away. */
    onDone: () => void;
}

const FADE_MS = 500;
// A new order each time, so that no seed is always the first.
const newOrder = (): TreeSeed[] => shuffled(TREE_SEEDS);

/**
 * The choice of a seed (ADR 0080): the sack, a seed in its world, and the planting. Until a seed is planted one may
 * look at all three; afterwards it stays. It fills its parent.
 * @param props - Component props, see {@link SeedChoiceProps}
 * @returns The choice
 */
const SeedChoice = ({ bottomSpace, top, isTreeReady, onPlant, onFallen, onDone }: SeedChoiceProps): ReactElement => {
    const isCalm = useReducedMotion();
    const [order] = useState(newOrder);
    const [room, setRoom] = useState<ChoiceRoom | null>(null);
    const [look, setLook] = useState<{ seed: TreeSeed; from: Box } | null>(null);
    const [planting, setPlanting] = useState<{ from: Box; tree: LoadedTree | null } | null>(null);
    const [isCovered, setIsCovered] = useState(false);
    const cover = useCallback(() => {
        setIsCovered(true);
        onFallen();
    }, [onFallen]);
    const [worldOpacity] = useState(() => new Animated.Value(0));

    const lookAt = useCallback((seed: TreeSeed, from: Box): void => {
        setLook({ seed, from });
        // The tree is needed as soon as its seed is planted.
        void loadTree(seed).catch(() => undefined);
    }, []);
    const isLooking = look !== null;
    useEffect(() => {
        if (!isLooking) return undefined;
        const fade = Animated.timing(worldOpacity, { toValue: 1, duration: FADE_MS, easing: Easing.bezier(0.25, 0.1, 0.25, 1), useNativeDriver: false });
        fade.start();
        return () => fade.stop();
    }, [isLooking, worldOpacity]);

    const isPlanted = useRef(false);
    const plant = async (from: Box): Promise<void> => {
        // A second, impatient tap comes before anything on the screen has changed.
        if (!look || isPlanted.current) return;
        isPlanted.current = true;
        // Without a connection the tree may be missing: the seed is planted all the same, just without its fall.
        const tree = await loadTree(look.seed).catch(() => null);
        setPlanting({ from, tree });
        if (!(await onPlant(look.seed))) {
            isPlanted.current = false;
            setPlanting(null);
        } else if (!tree) onDone();
    };

    return (
        <View
            style={StyleSheet.absoluteFill}
            onLayout={({ nativeEvent: { layout } }) => setRoom({ width: layout.width, height: layout.height - bottomSpace, top })}
            testID="seed-choice"
        >
            {room && !planting?.tree ? <SackScene room={room} order={order} isCalm={isCalm} onLook={lookAt} /> : null}
            {room && look && !isCovered ? (
                <Animated.View style={[StyleSheet.absoluteFill, { opacity: worldOpacity }]}>
                    <WorldScene
                        room={room} bottomSpace={bottomSpace} seed={look.seed} others={order.filter((seed) => seed !== look.seed)}
                        from={look.from} isCalm={isCalm} isPlanting={planting !== null}
                        onLook={lookAt} onPlant={(from) => void plant(from)}
                    />
                </Animated.View>
            ) : null}
            {room && look && planting?.tree ? (
                <PlantingScene
                    room={room} bottomSpace={bottomSpace} seed={look.seed} stages={planting.tree.data.stages} from={planting.from}
                    isCalm={isCalm} isTreeReady={isTreeReady} onCovered={cover} onDone={onDone}
                />
            ) : null}
        </View>
    );
};

export default SeedChoice;
