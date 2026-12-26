/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { MUSCLES_OF_PART, statusOfSets } from '@core/training';
import type { BodyPart, Muscle, MuscleFocus, PartSets, SetAims } from '@core/training';
import { ChevronRightIcon } from '@shared/icons';
import { STUDY_SOURCES } from '@shared/StudyNote';
import type { StudySource } from '@shared/StudyNote';
import { useSettingInfo } from '@shared/useSettingInfo';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import FocusPicker from '../FocusPicker';
import StatusFill from '../StatusFill';
import { BulbIcon } from '../TrainingIcons';
import { useTrainingWords } from '../useTrainingWords';
import strings from './WeeklySetsScreen.i18n';

const BAR_HEIGHT = 8;

// Only what a study shows is said about a part, so most have no tip.
const TIPS: Partial<Record<BodyPart, { text: 'tip_chest' | 'tip_back'; source: StudySource }>> = {
    chest: { text: 'tip_chest', source: STUDY_SOURCES.chestTip[0] },
    back: { text: 'tip_back', source: STUDY_SOURCES.backTip[0] },
};

/** Props of {@link PartDetails}. */
export interface PartDetailsProps {
    count: PartSets;
    aims: SetAims;
    focus: MuscleFocus | undefined;
    onFocus: (focus: MuscleFocus | undefined) => void;
    /** Opens the sheet with where a muscle's sets come from. */
    onOpenMuscle: (muscle: Muscle) => void;
}

/**
 * What an open row shows: the part's muscles, whether it is a weak or a strong point, its best range and a tip from a study.
 * @param props - Component props, see {@link PartDetailsProps}
 * @returns The details
 */
const PartDetails = ({ count, aims, focus, onFocus, onOpenMuscle }: PartDetailsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    const { hints } = useSettingInfo();
    const muscles = MUSCLES_OF_PART[count.part];
    const status = statusOfSets(count, aims);
    const tip = hints ? TIPS[count.part] : undefined;

    const renderMuscle = (muscle: Muscle): ReactElement => {
        // One without any sets is listed too: it is the one to add an exercise for.
        const { sets, drops } = count.muscles.find(other => other.muscle === muscle) ?? { sets: 0, drops: 0 };
        const total = sets + drops;
        return (
            <Pressable
                key={muscle}
                style={styles.muscle}
                onPress={() => onOpenMuscle(muscle)}
                accessibilityRole="button"
                accessibilityLabel={`${words.muscle(muscle)}: ${words.setCount(total)}`}
                testID={`weekly-sets-muscle-${muscle}`}
            >
                <Text style={styles.muscleName}>{words.muscle(muscle)}</Text>
                <View style={styles.track}>{total > 0 ? <StatusFill status={status} height={BAR_HEIGHT} width={`${Math.min(1, total / aims.best.max) * 100}%`} /> : null}</View>
                <Text style={styles.muscleCount}>{words.setCount(total)}</Text>
                <ChevronRightIcon color={colors.textMuted} size={16} strokeWidth={2.6} />
            </Pressable>
        );
    };

    return (
        <>
            {/* A part of one muscle has nothing to break down. */}
            {muscles.length > 1 ? <View style={styles.muscles}>{muscles.map(renderMuscle)}</View> : null}
            <FocusPicker focus={focus} onChange={onFocus} />
            <Text style={styles.range} testID={`best-range-${count.part}`}>{t('bestRange', { ...aims.best })}</Text>
            {tip ? (
                <View style={styles.tip} testID={`tip-${count.part}`}>
                    <BulbIcon color={colors.primaryText} />
                    <Text style={styles.tipText}>
                        {t(tip.text)}{' '}
                        <Text style={styles.link} onPress={() => { void Linking.openURL(tip.source.url); }} accessibilityRole="link" accessibilityLabel={`${t('study')}: ${tip.source.name}`}>{t('study')}</Text>
                    </Text>
                </View>
            ) : null}
        </>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    muscles: { marginBottom: 8 },
    muscle: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10 },
    muscleName: { ...TEXT.link, fontFamily: TEXT.label.fontFamily, width: 104, color: colors.text },
    muscleCount: { ...TEXT.link, width: 36, textAlign: 'right', color: colors.text },
    track: { flex: 1, height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, backgroundColor: colors.track, overflow: 'hidden' },
    range: { ...TEXT.secondary, fontFamily: TEXT.label.fontFamily, color: colors.textSecondary, paddingHorizontal: 4, paddingTop: 10 },
    tip: { flexDirection: 'row', gap: 10, paddingHorizontal: 4, paddingTop: 12, paddingBottom: 4 },
    tipText: { ...TEXT.secondary, fontFamily: TEXT.label.fontFamily, flex: 1, color: colors.textSecondary },
    link: { fontFamily: TEXT.link.fontFamily, color: colors.primaryText, textDecorationLine: 'underline' },
});

export default PartDetails;
