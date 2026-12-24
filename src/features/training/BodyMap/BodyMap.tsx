/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';
import type { BodyPart, PartSets, SetsStatus } from '@core/training';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTrainingWords } from '../useTrainingWords';
import strings from './BodyMap.i18n';
import { BACK, BODY_HALF, FIGURE, FRONT, HEAD } from './bodyShapes';
import type { MuscleShape } from './bodyShapes';

const FIGURE_HEIGHT = 230;
const FIGURE_WIDTH = (FIGURE_HEIGHT * FIGURE.width) / FIGURE.height;
// "Trained" is the accent, paler than in the best range.
const TRAINED_OPACITY = 0.4;
const LEGEND = ['low', 'trained', 'best'] as const;
// The right half as it is, and mirrored at the middle for the left one.
const HALVES = [undefined, `translate(${FIGURE.width}, 0) scale(-1, 1)`];

/** Props of {@link BodyMap}. */
export interface BodyMapProps {
    /** The week's sets of each body part, and how well they train it. */
    parts: readonly (PartSets & { status: SetsStatus })[];
    /** The body part chosen in the map or the list below it. */
    selected: BodyPart | null;
    onSelect: (part: BodyPart) => void;
}

/**
 * The body from the front and the back, each muscle coloured by how well the week's sets train it. A tap on
 * a muscle chooses it; its name and sets stand below in place of what the colours mean.
 * @param props - Component props, see {@link BodyMapProps}
 * @returns The map
 */
const BodyMap = ({ parts, selected, onSelect }: BodyMapProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const byPart = new Map(parts.map(count => [count.part, count]));
    const chosen = selected ? byPart.get(selected) : undefined;

    const fills: Record<SetsStatus, { fill: string; fillOpacity?: number }> = {
        untrained: { fill: colors.textMuted, fillOpacity: TRAINED_OPACITY },
        low: { fill: colors.warning },
        trained: { fill: colors.primary, fillOpacity: TRAINED_OPACITY },
        best: { fill: colors.primary },
    };

    const renderFigure = (side: 'front' | 'back', shapes: readonly MuscleShape[]): ReactElement => (
        <View style={styles.figure} testID={`body-${side}`}>
            <Svg width={FIGURE_WIDTH} height={FIGURE_HEIGHT} viewBox={`0 0 ${FIGURE.width} ${FIGURE.height}`}>
                <Ellipse {...HEAD} fill={colors.track} />
                {HALVES.map(transform => (
                    <G key={transform ?? 'right'} transform={transform}>
                        <Path d={BODY_HALF} fill={colors.track} />
                        {shapes.map(({ part, path }) => (
                            <Path
                                key={path}
                                d={path}
                                {...fills[byPart.get(part)?.status ?? 'untrained']}
                                stroke={part === selected ? colors.text : 'none'}
                                strokeWidth={1.2}
                                onPress={() => onSelect(part)}
                                testID={transform ? undefined : `body-${side}-${part}`}
                            />
                        ))}
                    </G>
                ))}
            </Svg>
            <Text style={styles.caption}>{t(side)}</Text>
        </View>
    );

    return (
        <View style={styles.container} testID="body-map">
            <View style={styles.figures}>
                {renderFigure('front', FRONT)}
                {renderFigure('back', BACK)}
            </View>
            <View style={styles.below}>
                {chosen ? (
                    <Text style={styles.chosen} testID="body-chosen">{words.part(chosen.part)} · {words.shortSets(chosen)}</Text>
                ) : LEGEND.map(status => (
                    <View key={status} style={styles.meaning}>
                        <View style={[styles.dot, { backgroundColor: fills[status].fill, opacity: fills[status].fillOpacity ?? 1 }]} />
                        <Text style={styles.caption}>{t(status)}</Text>
                    </View>
                ))}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { gap: 8, paddingBottom: 8 },
    figures: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
    figure: { alignItems: 'center', gap: 4 },
    below: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 14, rowGap: 4, minHeight: 24 },
    chosen: { ...TEXT.link, color: colors.text },
    meaning: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    dot: { width: 10, height: 10, borderRadius: 5 },
    caption: { ...TEXT.label, color: colors.textMuted },
});

export default BodyMap;
