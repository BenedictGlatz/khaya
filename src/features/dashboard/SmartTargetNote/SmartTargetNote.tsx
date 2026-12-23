/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import type { TrackerChangeNote, TrackerSuggestion } from '@core/calculations';
import { formatSigned } from '@core/utils/signedNumber';
import Card from '@shared/Card';
import Button from '@shared/Button';
import ChameleonBadge from '@shared/ChameleonBadge';
import strings from './SmartTargetNote.i18n';

const BADGE_SIZE = 44;

/** Props of {@link SmartTargetNote}. */
export interface SmartTargetNoteProps {
    /** A change to confirm, or why the tracker waits. */
    suggestion: TrackerSuggestion;
    /** A change the tracker made by itself, not read yet; shown before a suggestion. */
    unseenChange: TrackerChangeNote | null;
    onAccept: () => void;
    onDismiss: () => void;
    onSeen: () => void;
}

/**
 * Whether the note has something to say, so that Start leaves no gap for an empty one.
 * @param suggestion - What the tracker suggests
 * @param unseenChange - A change it made by itself, not read yet
 * @returns Whether anything is shown
 */
export const hasSmartTargetNote = (suggestion: TrackerSuggestion, unseenChange: TrackerChangeNote | null): boolean =>
    unseenChange !== null || suggestion.kind !== 'none';

/**
 * The smart calorie target's word on Start (#316), under the phase card: a
 * change to confirm with its reason, the change it made by itself, or why it
 * waits after a stressful week. Nothing when there is nothing to say.
 * @param props - Component props, see {@link SmartTargetNoteProps}
 * @returns The note, or null
 */
const SmartTargetNote = ({ suggestion, unseenChange, onAccept, onDismiss, onSeen }: SmartTargetNoteProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);

    // How fast the weight moved and how fast the phase aims, in kg a week.
    const pace = (actual: number, expected: number): string =>
        t('pace', { actual: formatSigned(actual, language), expected: formatSigned(expected, language) });

    let body: ReactElement;
    if (unseenChange) {
        const kcal = String(Math.abs(unseenChange.kcalChange));
        body = (
            <>
                <Text style={styles.text}>{pace(unseenChange.actualKgPerWeek, unseenChange.expectedKgPerWeek)}</Text>
                <Text style={styles.question}>{t(unseenChange.kcalChange < 0 ? 'lowered' : 'raised', { kcal })}</Text>
                <View style={styles.buttons}>
                    <Button compact title={t('gotIt')} onPress={onSeen} testID="smart-target-seen" />
                </View>
            </>
        );
    } else if (suggestion.kind === 'change') {
        const kcal = String(Math.abs(suggestion.kcalChange));
        body = (
            <>
                <Text style={styles.text}>{pace(suggestion.actualKgPerWeek, suggestion.expectedKgPerWeek)}</Text>
                <Text style={styles.question}>{t(suggestion.kcalChange < 0 ? 'lowerQuestion' : 'raiseQuestion', { kcal })}</Text>
                <View style={styles.buttons}>
                    <Button compact variant="ghost" title={t('notNow')} onPress={onDismiss} testID="smart-target-dismiss" />
                    <Button compact title={t('apply')} onPress={onAccept} testID="smart-target-apply" />
                </View>
            </>
        );
    } else if (suggestion.kind === 'stress') {
        body = (
            <>
                <Text style={styles.text}>{pace(suggestion.actualKgPerWeek, suggestion.expectedKgPerWeek)}</Text>
                <Text style={styles.text}>{t('stress')}</Text>
                <View style={styles.buttons}>
                    <Button compact title={t('gotIt')} onPress={onDismiss} testID="smart-target-stress-seen" />
                </View>
            </>
        );
    } else {
        return null;
    }

    return (
        <Card style={styles.card} testID="smart-target-note">
            <View style={styles.heading}>
                <ChameleonBadge size={BADGE_SIZE} scene="front" color={colors.primary} washColor={colors.primarySoft} />
                <Text style={styles.title}>{t('title')}</Text>
            </View>
            {body}
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 10,
    },
    heading: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    title: {
        ...TEXT.listItem,
        color: colors.text,
    },
    text: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    question: {
        ...TEXT.listItem,
        color: colors.primaryText,
    },
    buttons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 8,
    },
});

export default SmartTargetNote;
