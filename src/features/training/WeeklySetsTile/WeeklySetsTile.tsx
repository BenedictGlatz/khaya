/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Rect } from 'react-native-svg';
import type { BodyPart, SetsStatus } from '@core/training';
import Card from '@shared/Card';
import { ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import BodyFigures from './BodyFigures';
import { figureColors } from './figureColors';
import strings from './WeeklySetsTile.i18n';

const FIGURES_WIDTH = 172;
const DOT = 18;
const EXPLAINED = ['best', 'trained', 'low'] as const;
// Two stripes across the dot of "too little".
const STRIPES = [-5.5, 2.3];
const STRIPE_WIDTH = 3.4;

/** Props of {@link WeeklySetsTile}. */
export interface WeeklySetsTileProps {
    /** How well each body part is trained by the plan's week, from `statusOfSets`. */
    statusOf: ReadonlyMap<BodyPart, SetsStatus>;
    /** Opens the page with the bars. */
    onPress: () => void;
}

/**
 * The sets each muscle gets in a week, at a glance: a coloured body and what its colours mean.
 * @param props - Component props, see {@link WeeklySetsTileProps}
 * @returns The card
 */
const WeeklySetsTile = ({ statusOf, onPress }: WeeklySetsTileProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const paint = figureColors(colors, isDarkMode);
    const radius = DOT / 2;
    return (
        <Card onPress={onPress} style={styles.card} accessibilityLabel={t('title')} testID="training-weekly-sets">
            <View style={styles.header}>
                <Text style={styles.title}>{t('title')}</Text>
                <ChevronRightIcon color={colors.textMuted} size={20} strokeWidth={2.6} />
            </View>
            <View style={styles.content}>
                <BodyFigures statusOf={statusOf} width={FIGURES_WIDTH} label={t('picture')} />
                <View style={styles.legend}>
                    {EXPLAINED.map(status => (
                        <View key={status} style={styles.entry}>
                            <Svg width={DOT} height={DOT}>
                                <Circle cx={radius} cy={radius} r={radius} fill={status === 'low' ? paint.low.fill : paint.muscle[status]} />
                                {status === 'low' ? (
                                    <>
                                        <Defs><ClipPath id="weekly-sets-dot"><Circle cx={radius} cy={radius} r={radius} /></ClipPath></Defs>
                                        <G clipPath="url(#weekly-sets-dot)">
                                            <G transform={`translate(${radius} ${radius}) rotate(45)`}>
                                                {STRIPES.map(x => <Rect key={x} x={x} y={-DOT} width={STRIPE_WIDTH} height={2 * DOT} fill={paint.low.stripe} />)}
                                            </G>
                                        </G>
                                    </>
                                ) : null}
                            </Svg>
                            <Text style={styles.meaning}>{t(status)}</Text>
                        </View>
                    ))}
                </View>
            </View>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 18, gap: 10 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { ...TEXT.section, fontSize: 20, lineHeight: 24, color: colors.text },
    content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 2, paddingRight: 10 },
    legend: { gap: 16 },
    entry: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    meaning: { ...TEXT.link, color: colors.text },
});

export default WeeklySetsTile;
