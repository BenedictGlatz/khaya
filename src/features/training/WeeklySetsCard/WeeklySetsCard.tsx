/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { HIGHEST_BEST_SETS, bestWeeklySets } from '@core/training';
import type { FocusTarget, GroupSets, Muscle, MuscleFocus, MuscleFocuses, MuscleGroup, TrainingLevel } from '@core/training';
import Card from '@shared/Card';
import { STUDY_SOURCES } from '@shared/StudyNote';
import { useSettingInfo } from '@shared/useSettingInfo';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import FocusPicker from '../FocusPicker';
import focusStrings from '../FocusPicker/FocusPicker.i18n';
import SetsRow from '../SetsRow';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WeeklySetsCard.i18n';

// The bars reach a little beyond the highest range, so that its end is seen.
const SHORTEST_SCALE = HIGHEST_BEST_SETS * 1.05;
// The legs are several muscle groups of their own for the studies (quads, hamstrings, …), so the range
// and the focus are each muscle's and not those of their sum.
const PER_MUSCLE: MuscleGroup = 'legs';

/** Props of {@link WeeklySetsCard}. */
export interface WeeklySetsCardProps {
    /** The week's sets by muscle group, as `weeklySets` counts them. */
    groups: GroupSets[];
    /** The user's training level; null when the profile does not say. */
    level: TrainingLevel | null;
    focuses: MuscleFocuses;
    /** Called with a muscle's new focus, undefined for none. */
    onFocus: (target: FocusTarget, focus: MuscleFocus | undefined) => void;
    /** Opens the profile, to enter the experience. */
    onOpenProfile: () => void;
}

/**
 * How many sets each muscle group gets in a week, with a frame around the range that builds muscle
 * best for the user's level. A tap on a group shows its muscles, and whether it is a weak or strong point.
 * @param props - Component props, see {@link WeeklySetsCardProps}
 * @returns The card
 */
const WeeklySetsCard = ({ groups, level, focuses, onFocus, onOpenProfile }: WeeklySetsCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: focusWord } = useTranslations(focusStrings);
    const words = useTrainingWords();
    const { studies } = useSettingInfo();
    const [openGroup, setOpenGroup] = useState<MuscleGroup | null>(null);
    const [openMuscle, setOpenMuscle] = useState<Muscle | null>(null);
    // The longest bar fills the row; the others are drawn in proportion.
    const scale = Math.max(SHORTEST_SCALE, ...groups.map(group => group.sets + group.drops));
    const hasDrops = groups.some(group => group.drops > 0);
    // The study covers trained people only, whose range is the advanced one.
    const sources = STUDY_SOURCES.weeklySets.filter(source => (level === null ? source.trainedOnly : level === 'advanced' || !source.trainedOnly));

    const markOf = (target: FocusTarget): string | undefined => {
        const focus = focuses[target];
        return focus && focusWord(focus);
    };
    const picker = (target: FocusTarget): ReactElement => <FocusPicker focus={focuses[target]} onChange={focus => onFocus(target, focus)} />;

    const renderInside = (group: GroupSets): ReactElement => {
        if (group.group === PER_MUSCLE) {
            return (
                <>
                    {group.muscles.map(count => (
                        <SetsRow
                            key={count.muscle}
                            small
                            name={words.muscle(count.muscle)}
                            mark={markOf(count.muscle)}
                            count={count}
                            range={bestWeeklySets(level, focuses[count.muscle])}
                            scale={scale}
                            open={openMuscle === count.muscle}
                            onToggle={() => setOpenMuscle(openMuscle === count.muscle ? null : count.muscle)}
                            testID={`weekly-sets-muscle-${count.muscle}`}
                        >
                            {picker(count.muscle)}
                        </SetsRow>
                    ))}
                </>
            );
        }
        return (
            <>
                {/* A group of one muscle has nothing to break down. */}
                {group.muscles.length > 1 ? group.muscles.map(count => (
                    <View key={count.muscle} style={styles.line} testID={`weekly-sets-muscle-${count.muscle}`}>
                        <Text style={styles.muscle}>{words.muscle(count.muscle)}</Text>
                        <Text style={styles.muscle}>{words.shortSets(count)}</Text>
                    </View>
                )) : null}
                {picker(group.group)}
            </>
        );
    };

    return (
        <Card style={styles.card} testID="weekly-sets">
            {groups.map(group => {
                const perMuscle = group.group === PER_MUSCLE;
                return (
                    <SetsRow
                        key={group.group}
                        name={words.group(group.group)}
                        mark={perMuscle ? undefined : markOf(group.group)}
                        count={group}
                        range={perMuscle ? undefined : bestWeeklySets(level, focuses[group.group])}
                        scale={scale}
                        open={openGroup === group.group}
                        onToggle={() => setOpenGroup(openGroup === group.group ? null : group.group)}
                        testID={`weekly-sets-${group.group}`}
                    >
                        {renderInside(group)}
                    </SetsRow>
                );
            })}
            <Text style={styles.note} testID="best-range-note">{t(level ?? 'unknown', { ...bestWeeklySets(level) })} {t('legs')}</Text>
            {level ? null : <Text style={styles.link} onPress={onOpenProfile} accessibilityRole="link" testID="best-range-profile">{t('enterExperience')}</Text>}
            {studies ? (
                <View style={styles.sources} testID="best-range-source">
                    <Text style={styles.sourceLabel}>{t('rangeSource')}</Text>
                    {sources.map(source => (
                        <Text key={source.url} style={styles.link} onPress={() => { void Linking.openURL(source.url); }} accessibilityRole="link">{source.name}</Text>
                    ))}
                </View>
            ) : null}
            <Text style={styles.note}>{hasDrops ? `${t('shares')} ${t('drops')}` : t('shares')}</Text>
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
