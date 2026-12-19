/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { LIST_ITEM_RADIUS, listItemSurface } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { loadClaudeNotes, saveClaudeNotes } from '@core/storage';
import { CLAUDE_NOTES_SAVE_DELAY_MS, MAX_CLAUDE_NOTES_LENGTH } from '@core/constants';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import strings from './ClaudeNotes.i18n';

// Whether what is typed is stored: shown below the field.
type SaveState = 'saved' | 'saving' | 'failed';

/**
 * Settings → Claude: the user's notes for Claude, a free text with their
 * planning preferences. Saved a moment after typing stops and when the field
 * is left; the sync takes them to the account, where Claude reads them.
 * @returns The page
 */
const ClaudeNotes = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors, isDarkMode);
    // Null until the stored notes are read, so a slow read never overwrites typing.
    const [notes, setNotes] = useState<string | null>(null);
    const [saveState, setSaveState] = useState<SaveState>('saved');
    const pendingSave = useRef<ReturnType<typeof setTimeout> | null>(null);
    // The text a pending save would store, for saving it when the page is left.
    const latestText = useRef('');

    useEffect(() => {
        let active = true;
        void loadClaudeNotes().then(stored => {
            if (active) setNotes(current => current ?? stored);
        });
        return () => { active = false; };
    }, []);

    const save = async (text: string): Promise<void> => {
        if (pendingSave.current) clearTimeout(pendingSave.current);
        pendingSave.current = null;
        setSaveState((await saveClaudeNotes(text)) ? 'saved' : 'failed');
    };

    // A save still waiting happens at once when the page is left.
    useEffect(() => () => {
        if (!pendingSave.current) return;
        clearTimeout(pendingSave.current);
        void saveClaudeNotes(latestText.current);
    }, []);

    const handleChange = (text: string): void => {
        setNotes(text);
        latestText.current = text;
        setSaveState('saving');
        if (pendingSave.current) clearTimeout(pendingSave.current);
        pendingSave.current = setTimeout(() => { void save(text); }, CLAUDE_NOTES_SAVE_DELAY_MS);
    };

    const text = notes ?? '';
    return (
        <View style={shared.section}>
            <Text style={shared.sectionTitle}>{t('title')}</Text>
            <Text style={[shared.settingDescription, styles.paragraph]}>{t('description')}</Text>
            <TextInput
                testID="claude-notes"
                style={styles.input}
                value={text}
                onChangeText={handleChange}
                onBlur={() => { if (pendingSave.current) void save(text); }}
                editable={notes !== null}
                multiline
                maxLength={MAX_CLAUDE_NOTES_LENGTH}
                placeholder={t('placeholder')}
                placeholderTextColor={colors.textMuted}
                textAlignVertical="top"
                accessibilityLabel={t('title')}
            />
            <View style={styles.footer}>
                <Text testID="claude-notes-state" style={[shared.settingDescription, saveState === 'failed' && styles.failed]}>
                    {t(saveState === 'saved' ? 'saved' : saveState === 'saving' ? 'saving' : 'saveFailed')}
                </Text>
                <Text style={shared.settingDescription}>
                    {t('characters', { count: text.length, max: MAX_CLAUDE_NOTES_LENGTH })}
                </Text>
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    paragraph: {
        marginBottom: 12,
        paddingHorizontal: 4,
    },
    // Tall enough for a few sentences; 16 px text keeps iOS from zooming in.
    input: {
        ...listItemSurface(colors, isDarkMode),
        minHeight: 180,
        borderRadius: LIST_ITEM_RADIUS,
        padding: 16,
        fontFamily: FONT_FAMILY.body600,
        fontSize: 16,
        color: colors.text,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
        paddingHorizontal: 4,
    },
    failed: {
        color: colors.error,
    },
});

export default ClaudeNotes;
