import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { createLogger } from '@core/logger';
import { useTranslations } from '@i18n/useTranslations';
import { useReducedMotion } from '@shared/useReducedMotion';
import { TEXT } from '@theme/typography';
import { loadTree, pictureUrl } from '../data/loadTree';
import { SCENE_COLORS } from '../engine/palette';
import type { TreeEngine } from '../engine/treeEngine';
import strings from './TreeScene.i18n';
import type { TreeSceneProps } from './TreeScene.types';
import { useSceneTexts } from './useSceneTexts';

const logger = createLogger('TreeScene');

/**
 * One tree at a height, in its world. A tap waters it with all waiting points: within a stage light
 * rises through the trunk and the tree stretches; at a stage's end it changes into the next one. A
 * tap without points lets it sway, a tap while something plays skips to the end. It fills its parent.
 *
 * On the web it draws itself straight into the page (`engine/`); that code and the tree's files are
 * loaded when the tree is first shown.
 * @param props - Component props, see {@link TreeSceneProps}
 * @returns The scene
 */
export default function TreeScene({ seed, heightCm, todayCm, waitingPoints, onWater, ref }: TreeSceneProps): ReactElement {
    const { t } = useTranslations(strings);
    const texts = useSceneTexts(seed);
    const isCalm = useReducedMotion();
    const container = useRef<View>(null);
    const engine = useRef<TreeEngine | null>(null);
    const [attempt, setAttempt] = useState(0);
    const [hasFailed, setHasFailed] = useState(false);
    // What the engine starts with once it is loaded, whatever changed meanwhile.
    const latest = useRef({ heightCm, todayCm, waitingPoints, isCalm, onWater });

    useEffect(() => {
        latest.current = { heightCm, todayCm, waitingPoints, isCalm, onWater };
        engine.current?.setState({ heightCm, todayCm, waitingPoints });
        engine.current?.setCalm(isCalm);
    }, [heightCm, todayCm, waitingPoints, isCalm, onWater]);

    useEffect(() => {
        let isMounted = true;
        Promise.all([import('../engine/treeEngine'), loadTree(seed)])
            .then(([{ createTreeEngine }, tree]) => {
                // On the web a View is an element of the page.
                const element = container.current as unknown as HTMLElement | null;
                if (!isMounted || !element) return;
                const { isCalm: calm, onWater: _onWater, ...state } = latest.current;
                engine.current = createTreeEngine(element, {
                    seed, data: tree.data, fileUrl: (stage, layer) => pictureUrl(tree, stage, layer), texts, state, isCalm: calm,
                    onWater: (points) => latest.current.onWater(points),
                });
            })
            .catch((error: unknown) => {
                logger.warn('The tree could not be loaded:', error);
                if (isMounted) setHasFailed(true);
            });
        return () => {
            isMounted = false;
            engine.current?.destroy();
            engine.current = null;
        };
    }, [seed, texts, attempt]);

    useImperativeHandle(ref, () => ({ water: () => engine.current?.tap() }), []);

    const { air, text } = SCENE_COLORS[seed];
    const tryAgain = (): void => {
        setHasFailed(false);
        setAttempt((count) => count + 1);
    };
    return (
        <View ref={container} style={[styles.scene, { backgroundColor: air }]} testID="tree-scene">
            {hasFailed ? (
                <Pressable style={styles.failed} onPress={tryAgain} accessibilityRole="button" testID="tree-retry">
                    <Text style={[styles.failedText, { color: text }]}>{t('loadFailed')}</Text>
                </Pressable>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    scene: { flex: 1, overflow: 'hidden' },
    failed: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
    failedText: { ...TEXT.listItem, textAlign: 'center' },
});
