/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './AutoSaveNote.i18n';

/** Props of {@link AutoSaveNote}. */
export interface AutoSaveNoteProps {
    /** What is missing before the form can be saved, translated; left out, all is well. */
    problem?: string | null;
}

/**
 * The line at the end of a form that saves itself (`useAutoSave`): that it does, or what keeps it from it.
 * @param props - Component props, see {@link AutoSaveNoteProps}
 * @returns The line
 */
const AutoSaveNote = ({ problem }: AutoSaveNoteProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    return problem
        ? <Text style={[styles.note, styles.problem]} accessibilityLiveRegion="polite" testID="auto-save-problem">{t('notSaved', { problem })}</Text>
        : <Text style={styles.note} testID="auto-save-note">{t('saves')}</Text>;
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    note: { ...TEXT.label, color: colors.textMuted, textAlign: 'center' },
    problem: { color: colors.warningText },
});

export default AutoSaveNote;
