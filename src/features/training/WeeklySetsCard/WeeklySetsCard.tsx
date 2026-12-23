/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { BEST_WEEKLY_SETS } from '@core/constants';
import type { GroupSets, MuscleGroup, SetCount } from '@core/training';
import Card from '@shared/Card';
import { ChevronRightIcon } from '@shared/icons';
import { STUDY_SOURCES } from '@shared/StudyNote';
import { useSettingInfo } from '@shared/useSettingInfo';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WeeklySetsCard.i18n';

const BAR_HEIGHT = 8;
const PIECE_GAP = 2;
// The drop sets' piece: the accent, paler than that of the sets.
const DROPS_OPACITY = 0.45;
// The frame around the best range stands out this far above and below the bar.
const RANGE_OVERHANG = 3;
// The bars reach a little beyond the best range, so that its end is seen.
const SHORTEST_SCALE = BEST_WEEKLY_SETS.max * 1.1;
// The legs are several muscle groups of their own for the studies (quads, hamstrings, …), so the range
// holds for each of them and not for their sum.
const RANGE_PER_MUSCLE: MuscleGroup = 'legs';

/** Props of {@link WeeklySetsCard}. */
export interface WeeklySetsCardProps {
    /** The week's sets by muscle group, as `weeklySets` counts them. */
    groups: GroupSets[];
}

/**
 * How many sets each muscle group gets in a week: a bar for each, the drop sets in a paler piece at
 * its end, and a frame around the range that builds muscle best. A tap on a group shows its muscles.
 * @param props - Component props, see {@link WeeklySetsCardProps}
 * @returns The card
 */
const WeeklySetsCard = ({ groups }: WeeklySetsCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const [openGroup, setOpenGroup] = useState<MuscleGroup | null>(null);
    // The longest bar fills the row; the others are drawn in proportion.
    const most = Math.max(SHORTEST_SCALE, ...groups.map(group => group.sets + group.drops));
    const hasDrops = groups.some(group => group.drops > 0);

    const { studies } = useSettingInfo();
    const [source] = STUDY_SOURCES.weeklySets;
    const share = (sets: number): `${number}%` => `${(sets / most) * 100}%`;

    const renderBar = ({ sets, drops }: SetCount, withRange: boolean): ReactElement => (
        <View>
            <View style={styles.track}>
                <View style={[styles.piece, { flexGrow: sets }]} />
                {drops > 0 ? <View style={[styles.piece, styles.drops, { flexGrow: drops }]} /> : null}
                <View style={{ flexGrow: Math.max(0, most - sets - drops) }} />
            </View>
            {withRange ? (
                <View pointerEvents="none" style={[styles.range, { left: share(BEST_WEEKLY_SETS.min), width: share(BEST_WEEKLY_SETS.max - BEST_WEEKLY_SETS.min) }]} testID="best-range" />
            ) : null}
        </View>
    );

    return (
        <Card style={styles.card} testID="weekly-sets">
            {groups.map(group => {
                const isOpen = openGroup === group.group;
                // A group of one muscle has nothing more to show.
                const canOpen = group.muscles.length > 1;
                return (
                    <View key={group.group}>
                        <Pressable
                            style={styles.row}
                            onPress={() => setOpenGroup(isOpen ? null : group.group)}
                            disabled={!canOpen}
                            accessibilityRole="button"
                            accessibilityLabel={`${words.group(group.group)}: ${words.shortSets(group)}`}
                            accessibilityState={{ expanded: isOpen, disabled: !canOpen }}
                            testID={`weekly-sets-${group.group}`}
                        >
                            <View style={styles.line}>
                                <Text style={styles.name}>{words.group(group.group)}</Text>
                                {canOpen ? (
                                    <View style={isOpen ? styles.arrowOpen : null}><ChevronRightIcon color={colors.textMuted} size={14} /></View>
                                ) : null}
                                <Text style={styles.count} testID={`weekly-sets-${group.group}-count`}>{words.shortSets(group)}</Text>
                            </View>
                            {renderBar(group, group.group !== RANGE_PER_MUSCLE)}
                        </Pressable>
                        {isOpen ? (
                            <View style={styles.muscles}>
                                {group.muscles.map(muscle => (
                                    <View key={muscle.muscle} style={styles.muscleRow} testID={`weekly-sets-muscle-${muscle.muscle}`}>
                                        <View style={styles.line}>
                                            <Text style={styles.muscle}>{words.muscle(muscle.muscle)}</Text>
                                            <Text style={styles.muscleCount}>{words.shortSets(muscle)}</Text>
                                        </View>
                                        {group.group === RANGE_PER_MUSCLE ? renderBar(muscle, true) : null}
                                    </View>
                                ))}
                            </View>
                        ) : null}
                    </View>
                );
            })}
            <Text style={styles.note}>{t('range', BEST_WEEKLY_SETS)}</Text>
            {studies ? (
                <Text style={styles.source} onPress={() => { void Linking.openURL(source.url); }} accessibilityRole="link" testID="best-range-source">
                    {t('rangeSource', { source: source.name })}
                </Text>
            ) : null}
            <Text style={styles.note}>{hasDrops ? `${t('shares')} ${t('drops')}` : t('shares')}</Text>
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 4 },
    row: { minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', gap: 6, paddingVertical: 4 },
    line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    name: { ...TEXT.link, color: colors.text },
    arrowOpen: { transform: [{ rotate: '90deg' }] },
    count: { ...TEXT.link, color: colors.text, marginLeft: 'auto' },
    track: { flexDirection: 'row', gap: PIECE_GAP, height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, backgroundColor: colors.track, overflow: 'hidden' },
    piece: { flexBasis: 0, backgroundColor: colors.primary },
    drops: { opacity: DROPS_OPACITY },
    range: {
        position: 'absolute',
        top: -RANGE_OVERHANG,
        bottom: -RANGE_OVERHANG,
        borderWidth: 1.5,
        borderRadius: BAR_HEIGHT / 2 + RANGE_OVERHANG,
        borderColor: colors.text,
    },
    muscles: { gap: 10, paddingLeft: 14, paddingTop: 6, paddingBottom: 10 },
    muscleRow: { gap: 8 },
    muscle: { ...TEXT.secondary, color: colors.textSecondary },
    muscleCount: { ...TEXT.secondary, color: colors.textSecondary, marginLeft: 'auto' },
    source: { ...TEXT.label, color: colors.primaryText, textDecorationLine: 'underline', marginTop: 4 },
    note: { ...TEXT.label, color: colors.textMuted, marginTop: 8 },
});

export default WeeklySetsCard;
