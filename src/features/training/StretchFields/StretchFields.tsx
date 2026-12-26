/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { STRETCH_AREAS } from '@core/training';
import type { Measure, StretchArea } from '@core/training';
import FilterChips from '@shared/FilterChips';
import SegmentedControl from '@shared/SegmentedControl';
import Toggle from '@shared/Toggle';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './StretchFields.i18n';

const AREAS = [...STRETCH_AREAS, 'none'] as const;
// A stretch is held or repeated; minutes and rounds are for other sports.
const STRETCH_MEASURES = ['holds', 'sets'] as const;

/** Props of {@link StretchFields}. */
export interface StretchFieldsProps {
    /** What it stretches; undefined puts it under "Other". Left out of the form for a stretch of the app. */
    area: StretchArea | undefined;
    onArea?: (area: StretchArea | undefined) => void;
    measure: Measure;
    onMeasure: (measure: Measure) => void;
    eachSide: boolean;
    onEachSide: (eachSide: boolean) => void;
}

/**
 * What the form asks about a stretch: the part of the body, whether it is held or repeated, and whether once per side.
 * @param props - Component props, see {@link StretchFieldsProps}
 * @returns The fields
 */
const StretchFields = ({ area, onArea, measure, onMeasure, eachSide, onEachSide }: StretchFieldsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    return (
        <>
            {onArea ? (
                <View style={styles.choice}>
                    <Text style={styles.label}>{t('area')}</Text>
                    <FilterChips
                        chips={AREAS.map(key => ({ key, label: t(`area_${key}`) }))}
                        selected={area ?? 'none'}
                        onSelect={key => onArea(key === 'none' ? undefined : key)}
                        testIDPrefix="stretch-area"
                    />
                </View>
            ) : null}
            <View style={styles.choice}>
                <Text style={styles.label}>{t('measure')}</Text>
                <SegmentedControl
                    stretch
                    options={STRETCH_MEASURES.map(value => ({ value, label: t(value), testID: `exercise-measure-${value}` }))}
                    selected={measure === 'sets' ? 'sets' : 'holds'}
                    onSelect={onMeasure}
                />
            </View>
            <View style={styles.side}>
                <Text style={styles.sideText}>{t('eachSide')}</Text>
                <Toggle value={eachSide} onValueChange={onEachSide} label={t('eachSide')} testID="exercise-each-side" />
            </View>
        </>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    choice: { gap: 10 },
    label: { ...TEXT.link, color: colors.textSecondary },
    side: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: MIN_TOUCH_TARGET },
    sideText: { ...TEXT.button, color: colors.text },
});

export default StretchFields;
