/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { useSettingInfo } from '@shared/useSettingInfo';
import { STUDY_SOURCES } from './studies';
import type { StudyTopic } from './studies';
import strings from './StudyNote.i18n';

/** Props of {@link StudyNote}. */
export interface StudyNoteProps {
    topic: StudyTopic;
    /** Room around the note where its card gives none. */
    style?: StyleProp<ViewStyle>;
}

/**
 * What studies say about a setting, with links to them. Shown only once the user has switched the
 * studies on (Settings → General, #400).
 * @param props - Component props, see {@link StudyNoteProps}
 * @returns The note, or nothing
 */
const StudyNote = ({ topic, style }: StudyNoteProps): ReactElement | null => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const { studies } = useSettingInfo();
    if (!studies) return null;
    const styles = createStyles(colors);

    return (
        <View style={[styles.note, style]} testID={`study-${topic}`}>
            <Text style={styles.title}>{t('title')}</Text>
            <Text style={styles.text}>{t(topic)}</Text>
            <View style={styles.sources}>
                {STUDY_SOURCES[topic].map(source => (
                    <Text
                        key={source.url}
                        style={styles.source}
                        onPress={() => { void Linking.openURL(source.url); }}
                        accessibilityRole="link"
                        accessibilityHint={t('openSource', { source: source.name })}
                    >
                        {source.name}
                    </Text>
                ))}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Set apart from the setting's own texts by a line in the accent.
    note: {
        borderLeftWidth: 3,
        borderLeftColor: colors.primary,
        paddingLeft: 12,
        marginVertical: 4,
        gap: 2,
    },
    title: {
        ...TEXT.label,
        color: colors.text,
    },
    text: {
        ...TEXT.label,
        fontFamily: FONT_FAMILY.body600,
        color: colors.textSecondary,
    },
    sources: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: 14,
    },
    source: {
        ...TEXT.label,
        color: colors.primaryText,
        textDecorationLine: 'underline',
        paddingVertical: 6,
    },
});

export default StudyNote;
