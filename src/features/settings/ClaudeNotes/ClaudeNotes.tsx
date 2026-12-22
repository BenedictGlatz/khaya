/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, TextInput, StyleSheet, useWindowDimensions } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { CARD_PADDING, cardSurface } from '@theme/surfaces';
import SectionHeader from '@shared/SectionHeader';
import { CheckIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { loadClaudeNotes, saveClaudeNotes } from '@core/storage';
import { CLAUDE_NOTES_SAVE_DELAY_MS, MAX_CLAUDE_NOTES_LENGTH } from '@core/constants';
import { createSettingsStyles } from '@features/settings/settingsStyles';
import strings from './ClaudeNotes.i18n';
import SettingHint from '@shared/SettingHint';

// The field is at least this tall, and takes this much of a taller screen.
const MIN_FIELD_HEIGHT = 340;
const FIELD_SCREEN_SHARE = 0.5;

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
    const { height: screenHeight } = useWindowDimensions();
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
            <SectionHeader title={t('title')} />
            <SettingHint style={[shared.settingDescription, styles.paragraph]}>{t('description')}</SettingHint>
            <TextInput
                testID="claude-notes"
                style={[styles.input, { minHeight: Math.max(MIN_FIELD_HEIGHT, screenHeight * FIELD_SCREEN_SHARE) }]}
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
                <View style={styles.state}>
                    {saveState === 'saved' ? <CheckIcon color={colors.primaryText} size={14} strokeWidth={2.8} /> : null}
                    <Text testID="claude-notes-state" style={[styles.stateText, saveState === 'failed' && styles.failed]}>
                        {t(saveState === 'saved' ? 'saved' : saveState === 'saving' ? 'saving' : 'saveFailed')}
                    </Text>
                </View>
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
    // 16 px text keeps iOS from zooming in.
    input: {
        ...cardSurface(colors, isDarkMode),
        padding: CARD_PADDING,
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
    // Green with a tick once stored, as in the design.
    state: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    stateText: {
        ...TEXT.label,
        color: colors.primaryText,
    },
    failed: {
        color: colors.errorText,
    },
});

export default ClaudeNotes;
