import React, { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { TreeSeed } from '@core/tree';
import { messageAlert } from '@core/utils/confirmAlert';
import type { RootScreenProps } from '@navigation/types';
import BackButton from '@shared/BackButton';
import { ChevronRightIcon } from '@shared/icons';
import { heightOfBarArea } from '@shared/BottomNav/barSpace';
import { useTranslations } from '@i18n/useTranslations';
import { MIN_TOUCH_TARGET, PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import SeedChoice from '../SeedChoice';
import { CHOICE_COLORS } from '../SeedChoice/seedWorlds';
import TreeScene from '../TreeScene';
import { useTree } from '../useTree';
import strings from './TreeScreen.i18n';

// The scenes are drawn for a phone held upright; on a wide screen the page stays in the middle.
const WIDEST = 560;
const BACK_LEFT = 16;
const BACK_TOP = 12;
// Under the drop with the waiting points.
const POINTS_TOP = 110;
// Beside the chameleon on the bar.
const HINT_RIGHT = 104;
const HEADER_LEFT = BACK_LEFT + MIN_TOUCH_TARGET + 12;

/**
 * The tree's page: the choice of a seed as long as none is planted, afterwards the tree. Both fill the whole page, under
 * the status bar and the bottom bar, and have colours of their own in light and dark mode.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const TreeScreen = ({ navigation }: RootScreenProps<'Tree'>): ReactElement => {
    const { t } = useTranslations(strings);
    const { top, bottom } = useSafeAreaInsets();
    const bottomSpace = heightOfBarArea(bottom);
    const { tree, shownCm, plant, water, markShown } = useTree();
    // The choice stays over the tree while its seed falls into the ground.
    const [isPlanting, setIsPlanting] = useState(false);
    // The tree comes once the seed lies still: building it would hold up the fall.
    const [hasFallen, setHasFallen] = useState(false);
    const [isTreeReady, setIsTreeReady] = useState(false);

    const warn = useCallback(() => messageAlert(t('common:error'), t('errorSave'), 'warning'), [t]);
    const plantSeed = async (seed: TreeSeed): Promise<boolean> => {
        setIsPlanting(true);
        const isPlanted = await plant(seed);
        if (!isPlanted) {
            setIsPlanting(false);
            warn();
        }
        return isPlanted;
    };
    const pour = useCallback((points: number): void => {
        void water(points).then((isStored) => { if (!isStored) warn(); });
    }, [water, warn]);
    const onShown = useCallback((heightCm: number): void => {
        setIsTreeReady(true);
        markShown(heightCm);
    }, [markShown]);
    const showTree = useCallback(() => setHasFallen(true), []);
    const endPlanting = useCallback(() => setIsPlanting(false), []);

    const planting = tree?.planting;
    return (
        <View style={styles.page} testID="screen-tree">
            <StatusBar barStyle="light-content" backgroundColor={CHOICE_COLORS.night} />
            <View style={styles.scene}>
                {tree && planting && (!isPlanting || hasFallen) ? (
                    <TreeScene
                        seed={planting.seed} heightCm={tree.heightCm} todayCm={tree.todayCm} waitingPoints={tree.waitingPoints}
                        shownCm={shownCm} onShown={onShown} onWater={pour} bottomSpace={bottomSpace} headerLeft={HEADER_LEFT} hintRight={HINT_RIGHT}
                    />
                ) : null}
                {tree && (!planting || isPlanting) ? (
                    <SeedChoice top={top} bottomSpace={bottomSpace} isTreeReady={isTreeReady} onPlant={plantSeed} onFallen={showTree} onDone={endPlanting} />
                ) : null}
                {tree === null ? (
                    <Pressable style={styles.failed} onPress={() => navigation.replace('Tree')} accessibilityRole="button" testID="tree-unreadable">
                        <Text style={styles.failedText}>{t('errorLoad')}</Text>
                    </Pressable>
                ) : null}
                {tree && planting && !isPlanting ? (
                    <Pressable
                        style={[styles.points, { top: top + POINTS_TOP }]} onPress={() => navigation.navigate('Points', undefined, { pop: true })} accessibilityRole="button" hitSlop={8} testID="tree-points"
                    >
                        <Text style={styles.pointsText}>{t('todayPoints', { count: tree.todayPoints })}</Text>
                        <ChevronRightIcon color={CHOICE_COLORS.text} size={16} strokeWidth={3} />
                    </Pressable>
                ) : null}
                <View style={[styles.back, { top: top + BACK_TOP }]}>
                    <BackButton onPress={() => navigation.goBack()} testID="tree-back" />
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    page: { flex: 1, alignItems: 'center', backgroundColor: CHOICE_COLORS.night },
    scene: { flex: 1, width: '100%', maxWidth: WIDEST, overflow: 'hidden' },
    failed: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: PAGE_PADDING },
    failedText: { ...TEXT.listItem, color: CHOICE_COLORS.text, textAlign: 'center' },
    points: {
        position: 'absolute', right: BACK_LEFT, flexDirection: 'row', alignItems: 'center', gap: 2, height: 36, paddingLeft: 14, paddingRight: 8, borderRadius: 18,
        backgroundColor: 'rgba(20, 19, 15, 0.72)',
    },
    pointsText: { ...TEXT.label, color: CHOICE_COLORS.text },
    back: { position: 'absolute', left: BACK_LEFT },
});

export default TreeScreen;
