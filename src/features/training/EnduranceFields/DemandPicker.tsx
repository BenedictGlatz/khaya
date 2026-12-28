/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BODY_PARTS } from '@core/training';
import type { BodyPart, Demand, LoadLevel, MuscleDemands } from '@core/training';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import LoadFigures from '../WeeklySetsTile/LoadFigures';
import { loadColors } from '../WeeklySetsTile/loadColors';
import { useTrainingWords } from '../useTrainingWords';
import { demandOf, withNextDemand } from './demands';
import strings from './EnduranceFields.i18n';

const FIGURES_WIDTH = 240;
const DOT = 12;
const TONE: Readonly<Record<Demand, LoadLevel>> = { some: 'medium', strong: 'high' };

/** Props of {@link DemandPicker}. */
export interface DemandPickerProps {
    demands: MuscleDemands;
    onChange: (demands: MuscleDemands) => void;
}

/**
 * The muscles something by time demands: tapped on the figure, or on their names, which are easier to hit. Two steps, no percentages.
 * @param props - Component props, see {@link DemandPickerProps}
 * @returns The picker
 */
const DemandPicker = ({ demands, onChange }: DemandPickerProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const levelOf = new Map<BodyPart, LoadLevel>(BODY_PARTS.flatMap(part => {
        const demand = demandOf(demands, part);
        return demand ? [[part, TONE[demand]] as const] : [];
    }));
    const tap = (part: BodyPart): void => onChange(withNextDemand(demands, part));
    return (
        <View style={styles.container}>
            <View style={styles.figures}><LoadFigures levelOf={levelOf} width={FIGURES_WIDTH} label={t('figure')} onPart={tap} /></View>
            <View style={styles.chips}>
                {BODY_PARTS.map(part => {
                    const demand = demandOf(demands, part);
                    const name = words.loadedPart({ part, muscle: 'calves' });
                    return (
                        <TouchableOpacity
                            key={part}
                            style={[styles.chip, demand ? styles.chosen : null]}
                            onPress={() => tap(part)}
                            accessibilityRole="button"
                            accessibilityLabel={demand === 'strong' ? t('strong', { muscle: name }) : `${name}: ${t(demand ?? 'none')}`}
                            testID={`demand-${part}`}
                        >
                            {demand ? <View style={[styles.dot, { backgroundColor: loadColors(isDarkMode)[TONE[demand]] }]} /> : null}
                            <Text style={styles.name}>{demand === 'strong' ? t('strong', { muscle: name }) : name}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { gap: 16 },
    figures: { alignItems: 'center' },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: MIN_TOUCH_TARGET, borderRadius: MIN_TOUCH_TARGET / 2, borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.line, paddingHorizontal: 14 },
    chosen: { borderColor: colors.textMuted, backgroundColor: colors.surfaceLight },
    dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
    name: { ...TEXT.label, fontSize: 14, color: colors.text },
});

export default DemandPicker;
