/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatDollars } from '@core/ai';
import { CameraIcon } from '@features/assistant/AssistantIcons';
import { needsSettings } from '@features/assistant/assistantTypes';
import type { AssistantActions, AssistantView } from '@features/assistant/assistantTypes';
import strings from '@features/assistant/assistantWords.i18n';
import ToolLines from '@features/assistant/ToolLines';
import { isDeleting } from '@features/assistant/toolText';
import type { ToolLine } from '@features/assistant/toolText';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import type { ButtonVariant } from '@shared/Button/Button';
import IconButton from '@shared/IconButton';
import InputField from '@shared/InputField';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import BubbleTail, { BUBBLE_RIM, TAIL_HEIGHT } from './BubbleTail';
import SoundWave from './SoundWave';

/** Props of {@link AssistantBubble}. */
export interface AssistantBubbleProps {
    view: Exclude<AssistantView, { kind: 'closed' }>;
    actions: AssistantActions;
    /** What is written but not sent yet. */
    draft: string;
    /** Opens the settings of the AI. */
    onSetUp: () => void;
    /** The highest it may get; a longer answer scrolls inside it. */
    maxHeight: number;
}

/**
 * The chameleon's speech bubble (#559): what it says, what it did, and the buttons that go with it.
 * @param props - Component props, see {@link AssistantBubbleProps}
 * @returns The bubble
 */
const AssistantBubble = ({ view, actions, draft, onSetUp, maxHeight }: AssistantBubbleProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const isAsking = view.kind === 'asking';
    // Red only where something is lost for good.
    const rim = isAsking && isDeleting(view.tool) ? colors.errorText : colors.bubbleEdge;

    const button = (title: string, onPress: () => void, variant: ButtonVariant, testID: string): ReactElement =>
        <Button title={title} onPress={onPress} variant={variant} compact style={styles.button} testID={testID} />;
    const says = (text: string): ReactElement => <Text style={styles.says} testID="assistant-says">{text}</Text>;
    const buttons = (...children: ReactNode[]): ReactElement => <View style={styles.buttons}>{children.map((child, index) => <React.Fragment key={String(index)}>{child}</React.Fragment>)}</View>;
    const fine = button(t('fine'), actions.close, 'primary', 'assistant-close');
    const undo = button(t('undo'), actions.undo, 'secondary', 'assistant-undo');
    const camera = <IconButton onPress={actions.takePhoto} accessibilityLabel={t('photo')} testID="assistant-photo"><CameraIcon color={colors.text} /></IconButton>;
    const write = button(t('write'), actions.type, 'secondary', 'assistant-write');

    const renderLines = (lines: readonly ToolLine[]): ReactElement => <ToolLines lines={lines} isParted />;

    const renderView = (): ReactElement => {
        switch (view.kind) {
            case 'setup':
                return (
                    <>
                        {says(t(view.missing === 'key' ? 'setupKey' : 'setupModel'))}
                        {view.missing === 'key' ? <Text style={styles.small}>{t('setupKeyHint')}</Text> : null}
                        {buttons(button(t('hide'), actions.hide, 'secondary', 'assistant-hide'), button(t('setUp'), onSetUp, 'primary', 'assistant-set-up'))}
                    </>
                );
            case 'listening':
                return (
                    <>
                        {says(t('listening'))}
                        <SoundWave color={colors.primary} />
                        {buttons(button(t('common:cancel'), actions.close, 'secondary', 'assistant-close'), write, camera)}
                    </>
                );
            case 'typing': {
                const { photo, isPicking } = view;
                const send = (): void => { if (draft.trim() || photo) actions.send(draft); };
                return (
                    <>
                        {says(t(photo ? 'photoAdded' : 'typing'))}
                        {photo ? <Image source={{ uri: photo }} style={styles.photo} accessibilityLabel={t('photoShown')} testID="assistant-photo-shown" /> : null}
                        <InputField value={draft} onChangeText={actions.write} placeholder={t(photo ? 'photoPlaceholder' : 'placeholder')} accessibilityLabel={t('typing')} onSubmit={send} autoFocus={!isPicking} onCard style={styles.field} testID="assistant-input" />
                        {buttons(button(t('common:cancel'), actions.close, 'secondary', 'assistant-close'), button(t('send'), send, 'primary', 'assistant-send'), camera)}
                    </>
                );
            }
            case 'working':
                return (
                    <>
                        {view.said ? <Text style={styles.small}>{view.said}</Text> : null}
                        {says(t('working'))}
                        {buttons(button(t('common:cancel'), actions.close, 'secondary', 'assistant-close'))}
                    </>
                );
            case 'asking':
                return (
                    <>
                        {says(view.question)}
                        {renderLines(view.line.label || view.line.value ? [view.line] : [])}
                        {buttons(
                            button(t('common:cancel'), () => actions.decide(false), 'secondary', 'assistant-no'),
                            button(t(isDeleting(view.tool) ? 'delete' : 'yes'), () => actions.decide(true), isDeleting(view.tool) ? 'danger' : 'primary', 'assistant-yes'),
                        )}
                    </>
                );
            case 'answer': {
                const isQuestion = view.text.trim().endsWith('?');
                return (
                    <>
                        {says(view.text)}
                        {renderLines(view.lines)}
                        {view.passedLimit === null ? null : <Text style={styles.small} testID="assistant-limit">{t('passedLimit', { limit: formatDollars(view.passedLimit, language) })}</Text>}
                        {view.canUndo ? buttons(undo, fine) : isQuestion ? buttons(write, button(t('reply'), actions.speak, 'primary', 'assistant-reply')) : buttons(fine)}
                    </>
                );
            }
            case 'trouble': {
                const mayWrite = view.trouble === 'noMicrophone' || view.trouble === 'microphoneDenied' || view.trouble === 'cannotHear' || view.trouble === 'nothingHeard';
                return (
                    <>
                        {says(t(view.trouble))}
                        {view.lines.length > 0 ? <Text style={styles.small}>{t('alreadyDone')}</Text> : null}
                        {renderLines(view.lines)}
                        {view.canUndo ? buttons(undo, fine)
                            : mayWrite ? buttons(write, view.trouble === 'nothingHeard' ? button(t('again'), actions.speak, 'primary', 'assistant-reply') : fine)
                                : needsSettings(view.trouble) ? buttons(button(t('later'), actions.close, 'secondary', 'assistant-close'), button(t('settings'), onSetUp, 'primary', 'assistant-set-up'))
                                    : buttons(fine)}
                    </>
                );
            }
            case 'hidden':
                return <>{says(t('hidden'))}{buttons(fine)}</>;
            case 'undone':
                return <>{says(t(view.isDone ? 'undone' : 'notUndone'))}{buttons(fine)}</>;
        }
    };

    return (
        <View testID="assistant-bubble" accessibilityLiveRegion="polite">
            <View style={[styles.bubble, { borderColor: rim, maxHeight }]}>
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{renderView()}</ScrollView>
            </View>
            <View style={styles.tail} pointerEvents="none"><BubbleTail surface={colors.surface} rim={rim} /></View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    bubble: {
        backgroundColor: colors.surface,
        borderWidth: BUBBLE_RIM,
        borderRadius: 34,
        overflow: 'hidden',
    },
    content: {
        padding: 18,
        gap: 12,
    },
    // Its first point laps over the inside, so no line shows between the two.
    tail: {
        position: 'absolute',
        right: 36,
        bottom: BUBBLE_RIM + 1 - TAIL_HEIGHT,
    },
    says: {
        fontFamily: FONT_FAMILY.display600,
        fontSize: 19,
        lineHeight: 25,
        color: colors.text,
    },
    small: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    buttons: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 4,
    },
    button: {
        flex: 1,
    },
    photo: {
        width: '100%',
        height: 150,
        borderRadius: 18,
        resizeMode: 'cover',
    },
    field: {
        marginBottom: 0,
    },
});

export default AssistantBubble;
