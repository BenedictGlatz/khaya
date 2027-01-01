/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { Suspense, useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Tree } from '@core/tree';
import { DropIcon } from '@features/dashboard/DashboardIcons';
import { useTreeOnStart } from '@features/dashboard/useTreeOnStart';
import { FOOT_TEXT, SCENE_COLORS } from '@features/tree/engine/palette';
import { useSceneTexts } from '@features/tree/TreeScene/useSceneTexts';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { cardSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './TreeCard.i18n';
import { SackPicture, TreeWindow } from './treePictures';

const HEIGHT_PER_WIDTH = 0.82;
const HIGHEST = 380;
const FOOT_GAP = 12;
const SACK_WIDTH = 96;
const DROP_SIZE = 18;
const PILL_HEIGHT = 44;

/** Props of {@link TreeCard} and its tile. */
export interface TreeCardProps {
    /** Opens the tree's page, which begins with the choice of a seed. */
    onOpen: () => void;
    /** Opens the points of the days. */
    onOpenPoints: () => void;
}

// The tree in its world. A tap opens its page, where a tap waters it.
const PlantedTree = ({ tree, planting, onOpen }: Pick<TreeCardProps, 'onOpen'> & { tree: Tree; planting: NonNullable<Tree['planting']> }): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);
    const texts = useSceneTexts(planting.seed);
    const [width, setWidth] = useState(0);
    const height = Math.min(HIGHEST, Math.round(width * HEIGHT_PER_WIDTH));
    return (
        <Pressable
            style={[styles.world, { backgroundColor: SCENE_COLORS[planting.seed].air }]} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${texts.height(tree.heightCm)}. ${tree.waitingPoints > 0 ? t('waiting', { count: tree.waitingPoints }) : t('open')}`}
            onLayout={({ nativeEvent: { layout } }) => setWidth(layout.width)} testID="tree-card-open"
        >
            <View style={{ height }}>
                {width > 0 ? <Suspense fallback={null}><TreeWindow seed={planting.seed} heightCm={tree.heightCm} width={width} height={height} /></Suspense> : null}
            </View>
            <View style={styles.foot}>
                <View style={styles.height}><Text style={styles.metres} numberOfLines={1} testID="tree-card-metres">{texts.height(tree.heightCm)}</Text></View>
                {tree.waitingPoints > 0
                    ? (
                        <View style={styles.pill}>
                            <DropIcon color={colors.onPrimary} size={DROP_SIZE} />
                            <Text style={styles.pillText} testID="tree-card-waiting">{texts.points(tree.waitingPoints)}</Text>
                        </View>
                    )
                    : tree.todayCm > 0 ? <View style={styles.height}><Text style={styles.stage}>{texts.today(tree.todayCm)}</Text></View> : null}
            </View>
        </Pressable>
    );
};

/**
 * Start's tree card (#563): the tree as it stands, with the points that wait for the next watering, or the sack with the three
 * seeds as long as none is planted.
 * @param props - Component props, see {@link TreeCardProps}
 * @returns The card
 */
const TreeCard = ({ onOpen, onOpenPoints }: TreeCardProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t } = useTranslations(strings);
    const tree = useTreeOnStart();
    const texts = useSceneTexts(tree?.planting?.seed ?? 'moon');
    return (
        <View testID="tree-card">
            <SectionHeader
                title={tree?.planting ? texts.name : t('title')}
                actionLabel={tree?.planting ? t('todayPoints', { count: tree.todayPoints }) : undefined}
                onAction={onOpenPoints}
                actionTestID="tree-card-points"
            />
            {tree?.planting ? <PlantedTree tree={tree} planting={tree.planting} onOpen={onOpen} /> : (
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
    foot: {
        position: 'absolute',
        left: FOOT_GAP,
        right: FOOT_GAP,
        bottom: FOOT_GAP,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    texts: { flex: 1, gap: 2 },
    stage: { ...TEXT.label, color: FOOT_TEXT },
    // Dark behind the light text: a tall tree fills the lower edge with its own bright colours.
    height: { flexShrink: 1, height: PILL_HEIGHT, borderRadius: PILL_HEIGHT / 2, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: 'rgba(20, 19, 15, 0.72)' },
    metres: { ...TEXT.cardTitle, color: FOOT_TEXT },
    pill: { backgroundColor: colors.primary, borderRadius: PILL_HEIGHT / 2, height: PILL_HEIGHT, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6 },
    pillText: { ...TEXT.button, fontSize: 15, color: colors.onPrimary },
    choice: { gap: 16, minHeight: 190 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    sack: { width: SACK_WIDTH, height: SACK_WIDTH * 1.08 },
    question: { ...TEXT.cardTitle, color: colors.text },
    explanation: { ...TEXT.secondary, color: colors.textSecondary },
});

export default TreeCard;
