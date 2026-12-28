/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TRAINING_KINDS } from '@core/training';
import type { MuscleDemands, SportKind } from '@core/training';
import FilterChips from '@shared/FilterChips';
import StudyNote from '@shared/StudyNote';
import { ChevronDownIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, SMALL_EDGE_WIDTH, listItemSurface } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import EffortChoice from '../EffortChoice';
import { useTrainingWords } from '../useTrainingWords';
import DemandPicker from './DemandPicker';
import { demandedParts } from './demands';
import strings from './EnduranceFields.i18n';

/** Props of {@link EnduranceFields}. */
export interface EnduranceFieldsProps {
    kind: SportKind;
    onKind: (kind: SportKind) => void;
    demands: MuscleDemands;
    onDemands: (demands: MuscleDemands) => void;
    /** Whether the answers are known, from the app or from another exercise of the sport: then one line sums them up until it is tapped. */
    isKnown: boolean;
}

/**
 * What an exercise by minutes or rounds trains, how strenuous it mostly is and which muscles it demands. The app cannot tell that from the
 * name of a sport the user made up, so it asks, but only once for each sport (ADR 0073).
 * @param props - Component props, see {@link EnduranceFieldsProps}
 * @returns The fields
 */
const EnduranceFields = ({ kind, onKind, demands, onDemands, isKnown }: EnduranceFieldsProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const { t, language } = useTranslations(strings);
    const words = useTrainingWords();
    const [isOpened, setIsOpened] = useState(false);
    // The muscles are up to the user: a new sport stays short, and one opened to change it shows them right away.
    const [isPicking, setIsPicking] = useState(isKnown);
    const { trains, effort } = kind;
    const hasEndurance = trains === 'endurance' || trains === 'both';
    const muscles = demandedParts(demands).map(words.loadedPart).join(', ');

    if (isKnown && !isOpened) {
        const what = hasEndurance ? t('usually', { trains: t(`trains_${trains}`), effort: words.effort(effort).toLocaleLowerCase(language) }) : t(`trains_${trains}`);
        return (
            <Pressable style={styles.summary} onPress={() => setIsOpened(true)} accessibilityRole="button" accessibilityHint={t('change')} aria-expanded={false} testID="exercise-endurance">
                <View style={styles.words}>
                    <Text style={styles.what}>{what}</Text>
                    {hasEndurance ? <Text style={styles.hint}>{muscles || t('noMuscles')}</Text> : null}
                </View>
                <ChevronDownIcon color={colors.textMuted} size={18} strokeWidth={2.6} />
            </Pressable>
        );
    }
    return (
        <>
            <View style={styles.choice}>
                <Text style={styles.label}>{t('trains')}</Text>
                <FilterChips chips={TRAINING_KINDS.map(key => ({ key, label: t(`trains_${key}`) }))} selected={trains} onSelect={next => onKind({ ...kind, trains: next })} testIDPrefix="exercise-trains" />
            </View>
            {hasEndurance ? (
                <>
                    <View style={styles.choice}>
                        <Text style={styles.label}>{t('effort')}</Text>
                        <EffortChoice effort={effort} onChange={next => onKind({ ...kind, effort: next })} testID="exercise-effort" />
                        <Text style={styles.hint} testID="exercise-effort-hint">{t(`effortHint_${effort}`)}</Text>
                        <StudyNote topic="effort" />
                    </View>
                    <View style={styles.choice}>
                        <Text style={styles.label}>{t('muscles')}</Text>
                        {isPicking ? (
                            <>
                                <Text style={styles.hint}>{t('musclesHint')}</Text>
                                <DemandPicker demands={demands} onChange={onDemands} />
                            </>
                        ) : (
                            <Pressable style={styles.summary} onPress={() => setIsPicking(true)} accessibilityRole="button" aria-expanded={false} testID="exercise-muscles">
                                <Text style={[styles.what, styles.words]}>{t('choose')}</Text>
                                <Text style={styles.hint}>{t('voluntary')}</Text>
                                <ChevronDownIcon color={colors.textMuted} size={18} strokeWidth={2.6} />
                            </Pressable>
                        )}
                    </View>
                </>
            ) : null}
        </>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    summary: { ...listItemSurface(colors, isDarkMode), flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderRadius: LIST_ITEM_RADIUS, borderWidth: SMALL_EDGE_WIDTH, borderColor: colors.edge, paddingHorizontal: 16, paddingVertical: 11 },
    words: { flex: 1, gap: 2 },
    what: { ...TEXT.button, color: colors.text },
    choice: { gap: 10 },
    label: { ...TEXT.link, color: colors.textSecondary },
    hint: { ...TEXT.secondary, color: colors.textSecondary },
});

export default EnduranceFields;
