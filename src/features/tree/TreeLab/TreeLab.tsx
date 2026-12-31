import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TreeSeed } from '@core/tree';
import { MAX_POINTS_PER_DAY, TREE_SEEDS, TREE_STAGES, cmFromPoints, stageAt } from '@core/tree';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import { useTheme } from '@theme/ThemeContext';
import TreeScene from '../TreeScene';
import strings from './TreeLab.i18n';

interface LabState {
    seed: TreeSeed;
    heightCm: number;
    todayCm: number;
    collectedToday: number;
    waitingPoints: number;
}

// The address can name a height to begin with, in centimetres: /#tree-lab:75
const heightInAddress = (): number => Number(/:(\d+)$/.exec(globalThis.location?.hash ?? '')?.[1] ?? 0);
const start = (): LabState => ({ seed: 'moon', heightCm: heightInAddress(), todayCm: 0, collectedToday: 0, waitingPoints: 0 });
const BEFORE_STAGE_CM = 30;
const STAGE_POINTS = 50;

/**
 * A page for trying the tree out, by hand and in the web tests: points, days and stages at a tap.
 * It keeps nothing. Only builds made with EXPO_PUBLIC_TREE_LAB=1 have it, at `/#tree-lab`; the app
 * people use does not contain it (App.tsx).
 * @returns The page
 */
export default function TreeLab(): ReactElement {
    const { t } = useTranslations(strings);
    const { colors } = useTheme();
    const [state, setState] = useState(start);
    const collect = (points: number): void => setState((now) => {
        const added = Math.min(points, MAX_POINTS_PER_DAY - now.collectedToday);
        return { ...now, collectedToday: now.collectedToday + added, waitingPoints: now.waitingPoints + added };
    });
    const water = (points: number): void => setState((now) => ({
        ...now, heightCm: now.heightCm + cmFromPoints(points), todayCm: now.todayCm + cmFromPoints(points), waitingPoints: now.waitingPoints - points,
    }));
    // To just before the next stage, with enough points waiting to reach it.
    const nextStage = (): void => setState((now) => {
        const next = TREE_STAGES[stageAt(now.heightCm)];
        if (!next) return now;
        const heightCm = next.fromCm - BEFORE_STAGE_CM;
        return { ...now, heightCm, todayCm: heightCm < now.todayCm ? 0 : now.todayCm, waitingPoints: Math.max(now.waitingPoints, STAGE_POINTS), collectedToday: Math.max(now.collectedToday, STAGE_POINTS) };
    });
    return (
        <View style={styles.page}>
            <TreeScene
                seed={state.seed} heightCm={state.heightCm} todayCm={state.todayCm}
                waitingPoints={state.waitingPoints} onWater={water}
            />
            <View style={[styles.bar, { backgroundColor: colors.surface }]} testID="lab-bar">
                <View style={styles.row}>
                    <Button compact title={t('points', { count: 20 })} onPress={() => collect(20)} testID="lab-20" />
                    <Button compact title={t('points', { count: 50 })} onPress={() => collect(50)} testID="lab-50" />
                    <Button compact title={t('newDay')} onPress={() => setState((now) => ({ ...now, todayCm: 0, collectedToday: 0 }))} testID="lab-day" />
                    <Button compact title={t('nextStage')} onPress={nextStage} testID="lab-stage" />
                </View>
                <View style={styles.row}>
                    {TREE_SEEDS.map((seed) => (
                        <Button key={seed} compact title={t(seed)} onPress={() => setState((now) => ({ ...now, seed }))} testID={`lab-${seed}`} />
                    ))}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    page: { flex: 1 },
    bar: { padding: 8, gap: 6, overflow: 'hidden' },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
});
