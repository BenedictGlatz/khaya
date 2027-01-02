/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement, Ref } from 'react';
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { CameraIcon, MicrophoneIcon, SendIcon } from '@features/assistant/AssistantIcons';
import words from '@features/assistant/assistantWords.i18n';
import { useTranslations } from '@i18n/useTranslations';
import IconButton from '@shared/IconButton';
import { CloseIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { MIN_TOUCH_TARGET, NAV_BAR_SIDE_GAP, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { FONT_FAMILY } from '@theme/typography';
import strings from './MessageField.i18n';

/** Props of {@link MessageField}. */
export interface MessageFieldProps {
    draft: string;
    onWrite: (draft: string) => void;
    /** The photo that goes along. */
    photo?: string;
    onDropPhoto: () => void;
    onTakePhoto: () => void;
    onSend: () => void;
    onSpeak: () => void;
    /** Cancels what the chameleon is doing. */
    onStop: () => void;
    /** The chameleon listens, works or asks: there is only stopping. What is written meanwhile waits. */
    isBusy: boolean;
    inputRef?: Ref<TextInput>;
}

const LINE_HEIGHT = 22;
const MOST_LINES = 4;
const TEXT_PADDING = (MIN_TOUCH_TARGET - LINE_HEIGHT) / 2;
/** Between the field's edge and its round buttons. */
const INSET = 6;
const RADIUS = MIN_TOUCH_TARGET / 2 + INSET + SMALL_EDGE_WIDTH;
const PHOTO_SIZE = 84;

/**
 * The field at the foot of the conversation (#614): a pill as wide as the bar below it, with the camera on one side
 * and on the other the microphone, which becomes the button to send once there is something to send.
 * @param props - Component props, see {@link MessageFieldProps}
 * @returns The field
 */
const MessageField = ({ draft, onWrite, photo, onDropPhoto, onTakePhoto, onSend, onSpeak, onStop, isBusy, inputRef }: MessageFieldProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const { t: tWords } = useTranslations(words);
    const styles = createStyles(colors);
    const [isFocused, setIsFocused] = useState(false);
    const canSend = draft.trim() !== '' || photo !== undefined;

    const renderAction = (): ReactElement => {
        if (isBusy) return <IconButton onPress={onStop} accessibilityLabel={t('stop')} testID="message-stop"><CloseIcon color={colors.text} /></IconButton>;
        if (canSend) return <IconButton onPress={onSend} accent accessibilityLabel={tWords('send')} testID="message-send"><SendIcon color={colors.onPrimary} /></IconButton>;
        return <IconButton onPress={onSpeak} accent accessibilityLabel={t('speak')} testID="message-speak"><MicrophoneIcon color={colors.onPrimary} /></IconButton>;
    };

    return (
        <View style={[styles.field, isFocused ? styles.focused : null]} testID="message-field">
            {photo ? (
                <View style={styles.photoRow}>
                    <Image source={{ uri: photo }} style={styles.photo} accessibilityLabel={tWords('photoShown')} testID="message-photo-shown" />
                    <IconButton onPress={onDropPhoto} accessibilityLabel={t('dropPhoto')} testID="message-drop-photo"><CloseIcon color={colors.text} /></IconButton>
                </View>
            ) : null}
            <View style={styles.row}>
                <TouchableOpacity
                    onPress={onTakePhoto} disabled={isBusy} style={[styles.camera, isBusy ? styles.off : null]}
                    accessibilityRole="button" accessibilityLabel={tWords('photo')} testID="message-photo"
                >
                    <CameraIcon color={colors.textSecondary} />
                </TouchableOpacity>
                <View style={styles.writing}>
                    {/* A field does not grow with its text on the web. The same text unseen behind it gives it its height. */}
                    <Text style={[styles.text, styles.measure]} aria-hidden numberOfLines={MOST_LINES}>{`${draft} `}</Text>
                    <TextInput
                        ref={inputRef}
                        value={draft}
                        onChangeText={onWrite}
                        placeholder={photo ? tWords('photoPlaceholder') : t('placeholder')}
                        placeholderTextColor={colors.textMuted}
                        accessibilityLabel={t('write')}
                        multiline
                        // The return key sends, and the keyboard makes room for the answer.
                        blurOnSubmit
                        enterKeyHint="send"
                        onSubmitEditing={() => { if (!isBusy && canSend) onSend(); }}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                        style={[styles.text, styles.input]}
                        testID="message-input"
                    />
                </View>
                {renderAction()}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    field: {
        marginHorizontal: NAV_BAR_SIDE_GAP,
        padding: INSET,
        borderRadius: RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surface,
    },
    focused: {
        borderColor: colors.primary,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 4,
    },
    camera: {
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        alignItems: 'center',
        justifyContent: 'center',
    },
    off: {
        opacity: 0.4,
    },
    writing: {
        flex: 1,
    },
    text: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 16,
        lineHeight: LINE_HEIGHT,
        paddingVertical: TEXT_PADDING,
        paddingHorizontal: 2,
        color: colors.text,
    },
    measure: {
        opacity: 0,
    },
    input: {
        ...StyleSheet.absoluteFillObject,
        height: '100%',
        // The rim shows the focus, as in InputField.
        outlineStyle: 'solid',
        outlineWidth: 0,
    },
    photoRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 6,
        padding: 6,
        paddingBottom: 8,
    },
    photo: {
        width: PHOTO_SIZE,
        height: PHOTO_SIZE,
        borderRadius: 18,
        resizeMode: 'cover',
    },
});

export default MessageField;
