/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { CameraIcon } from '@features/assistant/AssistantIcons';
import type { AiTurn } from '@core/storage';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import strings from './SaidWords.i18n';

/** Props of {@link SaidWords}. */
export interface SaidWordsProps {
    turn: AiTurn;
    /** The photo that went with it, while the app still has it. */
    photo?: string;
    style?: StyleProp<ViewStyle>;
}

/**
 * What the user said or wrote, on the accent's wash at the right, with the photo that went along (#614).
 * @param props - Component props, see {@link SaidWordsProps}
 * @returns The words
 */
const SaidWords = ({ turn: { said, hasPhoto }, photo, style }: SaidWordsProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    return (
        <View style={[styles.place, style]}>
            {photo ? <Image source={{ uri: photo }} style={styles.photo} accessibilityLabel={t('photoShown')} testID="said-photo" /> : null}
            {hasPhoto && !photo ? <View style={styles.pill}><CameraIcon color={colors.text} /><Text style={styles.text}>{t('photo')}</Text></View> : null}
            {said ? <View style={styles.pill}><Text style={styles.text}>{said}</Text></View> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    place: {
        alignItems: 'flex-end',
        alignSelf: 'flex-end',
        maxWidth: '82%',
        gap: 6,
    },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.primarySoft,
        borderRadius: 20,
        paddingHorizontal: 15,
        paddingVertical: 9,
    },
    text: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 16,
        lineHeight: 21,
        color: colors.text,
        flexShrink: 1,
    },
    photo: {
        width: 132,
        height: 99,
        borderRadius: 20,
        resizeMode: 'cover',
    },
});

export default SaidWords;
