import React, { useEffect, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import type { TreeSeed } from '@core/tree';
import { TREE_SEEDS } from '@core/tree';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import { FONT_FAMILY } from '@theme/typography';
import choice from '../data/seedChoice.generated.json';
import { SCENE_COLORS } from '../engine/palette';
import treeStrings from '../TreeScene/TreeScene.i18n';
import type { Box, ChoiceRoom } from './choiceLayout';
import { isLowRoom, layOutWorld } from './choiceLayout';
import { ARRIVE_MS, arriveWay, follow } from './choiceMotion';
import { BALANCED_TEXT } from './balancedText';
import strings from './SeedChoice.i18n';
import { CHOICE_COLORS } from './seedWorlds';

/** Props of {@link WorldScene}. */
export interface WorldSceneProps {
    room: ChoiceRoom;
    /** Kept free below the room, for the bottom bar; the world goes on under it. */
    bottomSpace: number;
    /** The seed looked at. */
    seed: TreeSeed;
    /** The two others, in the order they came out of the sack. */
    others: readonly TreeSeed[];
    /** Where the seed comes from. */
    from: Box;
    isCalm: boolean;
    /** Set while the seed is planted: it leaves its place, and nothing can be tapped any more. */
    isPlanting: boolean;
    onLook: (seed: TreeSeed, from: Box) => void;
    /** Called with where the seed lies on the screen. */
    onPlant: (from: Box) => void;
}

const FADE_MS = 600;
const FOOT_GAP = 14;

// One of the later trees behind the seed. All three stay in place and fade into each other.
const Silhouette = ({ seed, box, isShown }: { seed: TreeSeed; box: Box; isShown: boolean }): ReactElement => {
    const [opacity] = useState(() => new Animated.Value(isShown ? 1 : 0));
    useEffect(() => {
        const fade = Animated.timing(opacity, { toValue: isShown ? 1 : 0, duration: FADE_MS, easing: Easing.bezier(0.25, 0.1, 0.25, 1), useNativeDriver: false });
        fade.start();
        return () => fade.stop();
    }, [isShown, opacity]);
    return (
        <Animated.View style={[styles.placed, { left: box.x, top: box.y, width: box.width, height: box.height, opacity }]}>
            <SvgXml xml={choice.seeds[seed].silhouette} width="100%" height="100%" />
        </Animated.View>
    );
};

/**
 * The second scene of the seed choice: one seed large in its world, the later tree as a silhouette behind it. The
 * other two can still be looked at; planting is for good.
 * @param props - Component props, see {@link WorldSceneProps}
 * @returns The scene
 */
const WorldScene = ({ room, bottomSpace, seed, others, from, isCalm, isPlanting, onLook, onPlant }: WorldSceneProps): ReactElement => {
    const { t } = useTranslations(strings);
    const { t: tTree } = useTranslations(treeStrings);
    const layout = useMemo(() => layOutWorld(room), [room]);
    const [clock] = useState(() => new Animated.Value(isCalm ? ARRIVE_MS : 0));
    const isLow = isLowRoom(room);
    const colors = SCENE_COLORS[seed];

    // The seed comes from where it was tapped, each time another one is.
    useEffect(() => {
        if (isCalm) return undefined;
        clock.setValue(0);
        const arrive = Animated.timing(clock, { toValue: ARRIVE_MS, duration: ARRIVE_MS, easing: Easing.linear, useNativeDriver: false });
        arrive.start();
        return () => arrive.stop();
    }, [seed, from, isCalm, clock]);
    const arriving = useMemo(() => {
        const { seed: box } = layout;
        const away = (time: number): number => 1 - arriveWay(time);
        const awayX = from.x + from.width / 2 - box.x - box.width / 2;
        const awayY = from.y + from.height / 2 - box.y - box.height / 2;
        return [
            { translateX: follow(clock, [0, ARRIVE_MS], (time) => awayX * away(time)) },
            { translateY: follow(clock, [0, ARRIVE_MS], (time) => awayY * away(time)) },
            { scale: follow(clock, [0, ARRIVE_MS], (time) => 1 + (from.width / box.width - 1) * away(time)) },
        ];
    }, [layout, from, clock]);

    return (
        <View style={[styles.scene, { backgroundColor: colors.air }]} testID="seed-world" pointerEvents={isPlanting ? 'none' : 'auto'}>
            {TREE_SEEDS.map((each) => <Silhouette key={each} seed={each} box={layout.silhouette} isShown={each === seed} />)}
            <View style={[styles.text, { top: layout.nameTop }]}>
                <Text style={[styles.name, isLow && styles.lowName]} accessibilityRole="header" accessibilityLiveRegion="polite" testID="seed-name">{tTree(seed)}</Text>
            </View>
            <Animated.View
                pointerEvents="none"
                style={[styles.placed, { left: layout.seed.x, top: layout.seed.y, width: layout.seed.width, height: layout.seed.height, opacity: isPlanting ? 0 : 1, transform: arriving }]}
            >
                <SvgXml xml={choice.seeds[seed].onPlate} width="100%" height="100%" />
            </Animated.View>
            {others.map((other, index) => {
                const box = layout.others[index];
                if (!box) return null;
                return (
                    <Pressable
                        key={other} onPress={() => onLook(other, box)} testID={`look-${other}`}
                        accessibilityRole="button" accessibilityLabel={t('lookAt', { tree: tTree(other) })}
                        style={[styles.other, { left: box.x, top: box.y, width: box.width, height: box.height, borderRadius: box.width / 2 }]}
                    >
                        <SvgXml xml={choice.seeds[other].shining} width={box.width - 4} height={box.height - 4} />
                    </Pressable>
                );
            })}
            <View style={[styles.foot, { bottom: bottomSpace + FOOT_GAP }]}>
                <Button title={t('plant')} onPress={() => onPlant(layout.seed)} disabled={isPlanting} style={styles.plant} textStyle={styles.plantText} testID="plant-seed" />
                <Text style={[styles.forGood, BALANCED_TEXT]}>{t('forGood')}</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    scene: { ...StyleSheet.absoluteFillObject },
    placed: { position: 'absolute' },
    text: { position: 'absolute', left: 24, right: 24 },
    name: { fontFamily: FONT_FAMILY.display700, fontSize: 28, lineHeight: 33.04, color: CHOICE_COLORS.text, textAlign: 'center' },
    lowName: { fontSize: 26, lineHeight: 30.68 },
    other: { position: 'absolute', backgroundColor: CHOICE_COLORS.night, borderWidth: 2, borderColor: CHOICE_COLORS.text },
    foot: { position: 'absolute', left: 20, right: 20 },
    plant: { height: 56, borderRadius: 28 },
    plantText: { fontSize: 18, lineHeight: 22 },
    forGood: { fontFamily: FONT_FAMILY.body700, fontSize: 14.5, lineHeight: 19, marginTop: 9, color: CHOICE_COLORS.text, textAlign: 'center' },
});

export default WorldScene;
