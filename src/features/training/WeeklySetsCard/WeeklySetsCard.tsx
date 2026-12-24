/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { HIGHEST_BEST_SETS, aimsOf, bestWeeklySets, minimumWeeklySets, statusOfSets } from '@core/training';
import type { BodyPart, MuscleFocus, MuscleFocuses, PartSets, TrainingLevel } from '@core/training';
import Card from '@shared/Card';
import SettingHint from '@shared/SettingHint';
import { STUDY_SOURCES } from '@shared/StudyNote';
import type { StudySource } from '@shared/StudyNote';
import { useSettingInfo } from '@shared/useSettingInfo';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import BodyMap from '../BodyMap';
import FocusPicker from '../FocusPicker';
import focusStrings from '../FocusPicker/FocusPicker.i18n';
import SetsRow from '../SetsRow';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WeeklySetsCard.i18n';

// The bars reach a little beyond the highest range, so that its end is seen.
const SHORTEST_SCALE = HIGHEST_BEST_SETS * 1.05;

/** Props of {@link WeeklySetsCard}. */
export interface WeeklySetsCardProps {
    /** The week's sets by body part, as `weeklySets` counts them. */
    parts: PartSets[];
    /** The user's training level; null when the profile does not say. */
    level: TrainingLevel | null;
    focuses: MuscleFocuses;
    /** Called with a muscle's new focus, undefined for none. */
    onFocus: (part: BodyPart, focus: MuscleFocus | undefined) => void;
    /** Opens the profile, to enter the experience. */
    onOpenProfile: () => void;
}

/**
 * How many sets each muscle group and each part of the legs gets in a week: on a coloured body, and as rows with a line at the minimum that
 * keeps it and a frame around the range that builds muscle best for the user's level. A tap on a row
 * shows its muscles, and whether it is a weak or strong point. What line, frame and shares mean is
 * explained only while the user has the hints switched on.
 * @param props - Component props, see {@link WeeklySetsCardProps}
 * @returns The card
 */
const WeeklySetsCard = ({ parts, level, focuses, onFocus, onOpenProfile }: WeeklySetsCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: focusWord } = useTranslations(focusStrings);
    const words = useTrainingWords();
    const { studies } = useSettingInfo();
    const [openPart, setOpenPart] = useState<BodyPart | null>(null);
    const minimum = minimumWeeklySets(level);
    // The longest bar fills the row; the others are drawn in proportion.
    const scale = Math.max(SHORTEST_SCALE, ...parts.map(part => part.sets + part.drops));
    const hasDrops = parts.some(part => part.drops > 0);
    // One source each: the study covers trained people, whose range is the advanced one; the ranges below are Nippard's.
    const isTrainedRange = level === null || level === 'advanced';
    const sources = STUDY_SOURCES.weeklySets.filter(source => Boolean(source.trainedOnly) === isTrainedRange);

    const minimumSources = STUDY_SOURCES[isTrainedRange ? 'minimumSetsAdvanced' : 'minimumSets'];

    const renderSources = (label: string, links: readonly StudySource[], testID: string): ReactElement => (
        <View style={styles.sources} testID={testID}>
            <Text style={styles.sourceLabel}>{label}</Text>
            {links.map(source => (
                <Text key={source.url} style={styles.link} onPress={() => { void Linking.openURL(source.url); }} accessibilityRole="link">{source.name}</Text>
            ))}
        </View>
    );

    const renderPart = (count: PartSets): ReactElement => {
        const { part, muscles } = count;
        const row = {
            name: words.part(part),
            count,
            scale,
            open: openPart === part,
            onToggle: () => setOpenPart(openPart === part ? null : part),
            testID: `weekly-sets-${part}`,
        };
        // A part of one muscle has nothing to break down.
        const breakdown = muscles.length > 1 ? muscles.map(muscle => (
            <View key={muscle.muscle} style={styles.line} testID={`weekly-sets-muscle-${muscle.muscle}`}>
                <Text style={styles.muscle}>{words.muscle(muscle.muscle)}</Text>
                <Text style={styles.muscle}>{words.shortSets(muscle)}</Text>
            </View>
        )) : null;
        const focus = focuses[part];
        const aims = aimsOf(part, level, focus);
        if (!aims) return <SetsRow key={part} {...row}>{breakdown}</SetsRow>;
        return (
            <SetsRow
                key={part}
                {...row}
                mark={focus && focusWord(focus)}
                range={aims.best}
                minimum={aims.minimum}
                warning={statusOfSets(count, aims) === 'low' ? t('tooFew') : undefined}
            >
                {breakdown}
                <FocusPicker focus={focus} onChange={next => onFocus(part, next)} />
            </SetsRow>
        );
    };

    return (
        <Card style={styles.card} testID="weekly-sets">
            <BodyMap
                parts={parts.map(count => ({ ...count, status: statusOfSets(count, aimsOf(count.part, level, focuses[count.part])) }))}
                selected={openPart}
                onSelect={part => setOpenPart(openPart === part ? null : part)}
            />
            {parts.map(renderPart)}
            <SettingHint style={styles.note} testID="minimum-note">{t('minimum', { sets: minimum })}</SettingHint>
            <SettingHint style={styles.note} testID="best-range-note">{t(level ?? 'unknown', { ...bestWeeklySets(level) })} {t('optional')}</SettingHint>
            {level ? null : <Text style={styles.link} onPress={onOpenProfile} accessibilityRole="link" testID="best-range-profile">{t('enterExperience')}</Text>}
            {studies ? renderSources(t('rangeSource'), sources, 'best-range-source') : null}
            {studies ? renderSources(t('minimumSource'), minimumSources, 'minimum-source') : null}
            <SettingHint style={styles.note} testID="shares-note">{hasDrops ? `${t('shares')} ${t('drops')}` : t('shares')}</SettingHint>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 4 },
    line: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
    muscle: { ...TEXT.secondary, color: colors.textSecondary },
    note: { ...TEXT.label, color: colors.textMuted, marginTop: 8 },
    sources: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 },
    sourceLabel: { ...TEXT.label, color: colors.textMuted, paddingVertical: 6 },
    link: { ...TEXT.label, color: colors.primaryText, textDecorationLine: 'underline', paddingVertical: 6 },
});

export default WeeklySetsCard;
