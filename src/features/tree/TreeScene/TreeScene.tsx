import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { stageAt, stageName } from '@core/tree';
import { createLogger } from '@core/logger';
import { useTranslations } from '@i18n/useTranslations';
import { useReducedMotion } from '@shared/useReducedMotion';
import { TEXT } from '@theme/typography';
import type { LoadedTree } from '../data/loadTree';
import { loadTree } from '../data/loadTree';
import type { SceneFrame } from '../engine/layout';
import { FOOT_TEXT, SCENE_COLORS } from '../engine/palette';
import StagePicture from './StagePicture';
import strings from './TreeScene.i18n';
import type { TreeSceneProps } from './TreeScene.types';
import { useSceneTexts } from './useSceneTexts';

const logger = createLogger('TreeScene');
const HEADER_TOP = 14;
const HEADER_RIGHT = 20;
// A card has a question mark in its upper right corner (#623).
const CARD_HEADER_RIGHT = 52;
const GROW_MS = 900;
const FADE_MS = 700;
const SWAY_MS = 260;
const TITLE_MS = 2400;
const GROWS_BY_ITSELF_AFTER_MS = 1100;

/**
 * One tree at a height, in its world; a tap waters it. The same props as on the web, where the iPhone
 * runs the app (ADR 0012). Android and native iOS show the picture of the stage for now: it grows softly
 * and a new stage fades in, without the water and the changes the web draws (ADR 0078).
 * @param props - Component props, see {@link TreeSceneProps}
 * @returns The scene
 */
export default function TreeScene({
    seed, heightCm, todayCm, waitingPoints, onWater, shownCm = heightCm, onShown, bottomSpace, headerLeft = 20, isCard = false, isResting = false, ref,
}: TreeSceneProps): ReactElement {
    const { t } = useTranslations(strings);
    const texts = useSceneTexts(seed, !isCard);
    const isCalm = useReducedMotion();
    const insets = useSafeAreaInsets();
    const { top, bottom } = isCard ? { top: 0, bottom: 0 } : insets;
    const [tree, setTree] = useState<LoadedTree | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [hasFailed, setHasFailed] = useState(false);
    const [room, setRoom] = useState<Omit<SceneFrame, 'headerTop'> | null>(null);
    // The height on the screen: it follows the tree's by itself after a moment, and at once after a tap.
    const [visibleCm, setVisibleCm] = useState(Math.min(shownCm, heightCm));
    const wasTapped = useRef(false);
    const [newStage, setNewStage] = useState<number | null>(null);
    const [growth] = useState(() => new Animated.Value(1));
    const [opacity] = useState(() => new Animated.Value(1));
    const titleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    useEffect(() => {
        let isMounted = true;
        loadTree(seed)
            .then((loaded) => { if (isMounted) setTree(loaded); })
            .catch((error: unknown) => {
                logger.warn('The tree could not be loaded:', error);
                if (isMounted) setHasFailed(true);
            });
        return () => { isMounted = false; };
    }, [seed, attempt]);
    useEffect(() => () => clearTimeout(titleTimer.current), []);

    const move = useCallback((value: Animated.Value, from: number, duration: number): void => {
        value.setValue(from);
        Animated.timing(value, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }, []);
    const water = useCallback((): void => {
        if (!waitingPoints) {
            if (!isCalm) move(growth, 1.015, SWAY_MS);
            return;
        }
        // The second tap of a double tap: the same points are not poured twice.
        if (wasTapped.current) return;
        wasTapped.current = true;
        onWater(waitingPoints);
    }, [waitingPoints, isCalm, growth, move, onWater]);
    useEffect(() => {
        // Nothing grows unseen: it waits until its page is the shown one.
        if (!tree || isResting) return undefined;
        const show = (): void => {
            const stage = stageAt(heightCm);
            if (heightCm > visibleCm && stage > stageAt(visibleCm)) {
                move(opacity, 0, FADE_MS);
                setNewStage(stage);
                clearTimeout(titleTimer.current);
                titleTimer.current = setTimeout(() => setNewStage(null), TITLE_MS);
            } else if (heightCm > visibleCm && !isCalm) move(growth, 0.97, GROW_MS);
            setVisibleCm(heightCm);
            onShown?.(heightCm);
        };
        const isUnseen = heightCm > Math.max(visibleCm, shownCm) && !wasTapped.current;
        wasTapped.current = false;
        const timer = setTimeout(show, isUnseen ? GROWS_BY_ITSELF_AFTER_MS : 0);
        return () => clearTimeout(timer);
    }, [tree, isResting, heightCm, visibleCm, shownCm, isCalm, growth, opacity, move, onShown]);
    useImperativeHandle(ref, () => ({ water }), [water]);

    const tryAgain = (): void => {
        setHasFailed(false);
        setAttempt((count) => count + 1);
    };
    const { air, text, softText } = SCENE_COLORS[seed];
    const headerTop = HEADER_TOP + top;
    if (hasFailed) {
        return (
            <Pressable style={[styles.scene, styles.failed, { backgroundColor: air }]} onPress={tryAgain} accessibilityRole="button" testID="tree-retry">
                <Text style={[styles.sentence, { color: text }]}>{t('loadFailed')}</Text>
            </Pressable>
        );
    }
    return (
        <Pressable
            style={[styles.scene, { backgroundColor: air }]} onPress={water} testID="tree-tap"
            accessibilityRole="button" accessibilityLabel={texts.tapLabel(waitingPoints)}
            onLayout={({ nativeEvent: { layout } }) => setRoom({ width: layout.width, height: layout.height })}
        >
            {tree && room ? (
                <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
                    <StagePicture tree={tree} heightCm={visibleCm} frame={{ width: room.width, height: room.height - (bottomSpace ?? 0), headerTop }} growth={growth} />
                </Animated.View>
            ) : null}
            <View style={[styles.header, { top: headerTop, left: headerLeft, right: isCard ? CARD_HEADER_RIGHT : HEADER_RIGHT }]}>
                {newStage === null ? (
                    <>
                        <Text style={[styles.name, { color: softText }]}>{texts.heading(stageName(stageAt(visibleCm)))}</Text>
                        <Text style={[styles.metres, { color: text }]} testID="tree-metres">{texts.height(visibleCm)}</Text>
                        {todayCm > 0 ? <Text style={[styles.name, { color: softText }]}>{texts.today(todayCm)}</Text> : null}
                    </>
                ) : (
                    <>
                        <Text style={[styles.metres, { color: text }]} testID="tree-title">{texts.stage(stageName(newStage))}</Text>
                        <Text style={[styles.sentence, { color: text }]}>{texts.stageSentence(stageName(newStage))}</Text>
                    </>
                )}
            </View>
            {waitingPoints > 0 ? (
                <View style={[styles.foot, { bottom: 20 + (bottomSpace ?? bottom) }]}>
                    <Text style={styles.waiting} testID="tree-waiting">{texts.points(waitingPoints)}</Text>
                    <Text style={styles.waiting}>{texts.hint}</Text>
                </View>
            ) : null}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    scene: { flex: 1, overflow: 'hidden' },
    failed: { alignItems: 'center', justifyContent: 'center', padding: 32 },
    header: { position: 'absolute' },
    name: { ...TEXT.button },
    metres: { ...TEXT.cardNumber },
    sentence: { ...TEXT.listItem },
    foot: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
    waiting: { ...TEXT.listItem, color: FOOT_TEXT, textAlign: 'center' },
});
