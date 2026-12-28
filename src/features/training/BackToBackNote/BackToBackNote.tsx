/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { BackToBack } from '@core/training';
import { WEEKDAY_KEYS } from '@core/utils/dates';
import IconButton from '@shared/IconButton';
import { CloseIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { BulbIcon } from '../TrainingIcons';
import strings from './BackToBackNote.i18n';

const DAYS_IN_WEEK = 7;

/** Props of {@link BackToBackNote}. */
export interface BackToBackNoteProps {
    /** The two trainings, from `useBackToBack`. */
    pair: BackToBack;
    /** Closes it for good. */
    onClose: () => void;
}

/**
 * A calm hint above the schedule when two trainings in a row demand the same muscle a lot: no mistake in the plan, so no warning colour, one
 * at a time, and closed it stays away (ADR 0073).
 * @param props - Component props, see {@link BackToBackNoteProps}
 * @returns The hint
 */
const BackToBackNote = ({ pair, onClose }: BackToBackNoteProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { first, second, weekday, part } = pair;
    const names = { first: first.name, second: second.name, muscle: t(`your_${part}`) };
    const dayName = (day: number): string => t(`common:weekdayLong_${WEEKDAY_KEYS[day % DAYS_IN_WEEK] ?? 'mon'}`);
    const text = weekday === null ? t('rhythm', names) : t('weekdays', { ...names, firstDay: dayName(weekday), secondDay: dayName(weekday + 1) });
    return (
        <View style={styles.note} testID="back-to-back">
            <BulbIcon color={colors.textSecondary} />
            <Text style={styles.text}>{text}</Text>
            <IconButton haptic onPress={onClose} accessibilityLabel={t('close')} testID="back-to-back-close">
                <CloseIcon color={colors.textSecondary} size={16} strokeWidth={2.6} />
            </IconButton>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    note: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surfaceLight, borderRadius: 20, paddingLeft: 14, paddingRight: 4, paddingVertical: 8 },
    text: { ...TEXT.secondary, flex: 1, color: colors.textSecondary },
});

export default BackToBackNote;
