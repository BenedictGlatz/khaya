/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { Suspense, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import type { Tree } from '@core/tree';
import { useTodaysParts } from '@features/dashboard/useTodaysParts';
import { SCENE_COLORS } from '@features/tree/engine/palette';
import { PointsHelp } from '@features/tree/PointsPyramid';
import { useSceneTexts } from '@features/tree/TreeScene/useSceneTexts';
import { usePouring } from '@features/tree/usePouring';
import { useTree } from '@features/tree/useTree';
import type { TreeData } from '@features/tree/useTree';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { cardSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './TreeCard.i18n';
import { SackPicture, TreeScene } from './treePictures';

// As high as the approved drawings need it, so that no tree is cut off; on a wide screen the trees get larger.
const HEIGHT_PER_WIDTH = 1.25;
const LOWEST = 440;
const HIGHEST = 560;
const SACK_WIDTH = 96;

/** Props of {@link TreeCard}. */
export interface TreeCardProps {
    /** Opens the tree's page, which begins with the choice of a seed. */
    onOpen: () => void;
    /** Opens the points of the days, month by month. */
    onOpenPoints: () => void;
}

// The tree in its world, as on its page: a tap waters it. Where the points come from is behind the card's link and the question mark.
const PlantedTree = ({ data, tree, planting }: { data: TreeData; tree: Tree; planting: NonNullable<Tree['planting']> }): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const isStartShown = useIsFocused();
    const { pour } = usePouring(data.water);
    const hasPoints = useTodaysParts() !== null;
    const [width, setWidth] = useState(0);
    const height = Math.min(HIGHEST, Math.max(LOWEST, Math.round(width * HEIGHT_PER_WIDTH)));
    return (
        <View style={styles.world} onLayout={({ nativeEvent: { layout } }) => setWidth(layout.width)}>
            <View style={{ height, backgroundColor: SCENE_COLORS[planting.seed].air }}>
                <Suspense fallback={null}>
                    <TreeScene
                        isCard isResting={!isStartShown} seed={planting.seed} heightCm={tree.heightCm} todayCm={tree.todayCm} waitingPoints={tree.waitingPoints}
                        shownCm={data.shownCm} onShown={data.markShown} onWater={pour}
                    />
                </Suspense>
            </View>
            {/* Beside the scene rather than in it: a tap on it must not water. */}
            {hasPoints ? <PointsHelp place="picture" /> : null}
        </View>
    );
};

/**
 * Start's tree card (#563): the tree in its world, which a tap waters right there (#618), or the sack with the three seeds as
 * long as none is planted.
 * @param props - Component props, see {@link TreeCardProps}
 * @returns The card
 */
const TreeCard = ({ onOpen, onOpenPoints }: TreeCardProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);
    const data = useTree();
    const { tree } = data;
    const texts = useSceneTexts(tree?.planting?.seed ?? 'moon');
    return (
        <View testID="tree-card">
            <SectionHeader
                title={tree?.planting ? texts.name : t('title')}
                actionLabel={tree?.planting ? t('todayPoints', { count: tree.todayPoints }) : undefined}
                onAction={onOpenPoints}
                actionTestID="tree-card-points"
            />
            {tree?.planting ? <PlantedTree data={data} tree={tree} planting={tree.planting} /> : (
                <Card style={styles.choice}>
                    {tree ? (
                        <>
                            <View style={styles.row}>
                                <View style={styles.sack}><Suspense fallback={null}><SackPicture width={SACK_WIDTH} /></Suspense></View>
                                <View style={styles.texts}>
                                    <Text style={styles.question}>{t('question')}</Text>
                                    <Text style={styles.explanation}>{t('explanation')}</Text>
                                </View>
                            </View>
                            <Button title={t('choose')} onPress={onOpen} testID="tree-card-choose" />
                        </>
                    ) : null}
                </Card>
            )}
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    world: { ...cardSurface(colors, isDarkMode), overflow: 'hidden' },
    texts: { flex: 1, gap: 2 },
    choice: { gap: 16, minHeight: 190 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    sack: { width: SACK_WIDTH, height: SACK_WIDTH * 1.08 },
    question: { ...TEXT.cardTitle, color: colors.text },
    explanation: { ...TEXT.secondary, color: colors.textSecondary },
});

export default TreeCard;
