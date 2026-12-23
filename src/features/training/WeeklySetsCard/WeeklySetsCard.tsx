/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { GroupSets, MuscleGroup, SetCount } from '@core/training';
import Card from '@shared/Card';
import { ChevronRightIcon } from '@shared/icons';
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

/** Props of {@link WeeklySetsCard}. */
export interface WeeklySetsCardProps {
    /** The week's sets by muscle group, as `weeklySets` counts them. */
    groups: GroupSets[];
}

/**
 * How many sets each muscle group gets in a week: a bar for each, the drop sets in a paler piece at
 * its end. A tap on a group shows its muscles.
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
    const most = Math.max(1, ...groups.map(group => group.sets + group.drops));
    const hasDrops = groups.some(group => group.drops > 0);

    const renderBar = ({ sets, drops }: SetCount): ReactElement => (
        <View style={styles.track}>
            <View style={[styles.piece, { flexGrow: sets }]} />
            {drops > 0 ? <View style={[styles.piece, styles.drops, { flexGrow: drops }]} /> : null}
            <View style={{ flexGrow: Math.max(0, most - sets - drops) }} />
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
                            {renderBar(group)}
                        </Pressable>
                        {isOpen ? (
                            <View style={styles.muscles}>
                                {group.muscles.map(muscle => (
                                    <View key={muscle.muscle} style={styles.line} testID={`weekly-sets-muscle-${muscle.muscle}`}>
                                        <Text style={styles.muscle}>{words.muscle(muscle.muscle)}</Text>
                                        <Text style={styles.muscleCount}>{words.shortSets(muscle)}</Text>
                                    </View>
                                ))}
                            </View>
                        ) : null}
                    </View>
                );
            })}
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
    muscles: { gap: 8, paddingLeft: 14, paddingTop: 6, paddingBottom: 10 },
    muscle: { ...TEXT.secondary, color: colors.textSecondary },
    muscleCount: { ...TEXT.secondary, color: colors.textSecondary, marginLeft: 'auto' },
    note: { ...TEXT.label, color: colors.textMuted, marginTop: 8 },
});

export default WeeklySetsCard;
