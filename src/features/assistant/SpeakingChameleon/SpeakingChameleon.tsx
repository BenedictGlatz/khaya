/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatDollars } from '@core/ai';
import strings from '@features/assistant/assistantWords.i18n';
import { BUBBLE_RIM } from '@features/assistant/AssistantBubble/BubbleTail';
import SoundWave from '@features/assistant/AssistantBubble/SoundWave';
import type { Saying } from '@features/assistant/conversationNow';
import SittingChameleon from '@features/assistant/SittingChameleon';
import ToolLines from '@features/assistant/ToolLines';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';

/** Props of {@link SpeakingChameleon}. */
export interface SpeakingChameleonProps {
    saying: Saying;
    /** What the user said, beside the chameleon. */
    children?: ReactNode;
    /** The month's limit in US dollars, when this is the moment to say that it is passed. */
    passedLimit: number | null;
    /** A tap on the chameleon. */
    onPress: () => void;
    /** Answers the question before something is deleted or replaced. */
    onDecide: (isAgreed: boolean) => void;
    /** Takes the changes back; left out when they cannot be taken back. */
    onUndo?: () => void;
    /** Opens the settings of the AI; left out where nothing is to be done there. */
    onSetUp?: () => void;
}

// The feet stand a little in the rim, as they do in the bar.
const FEET_IN_RIM = 3;

/**
 * The chameleon on the page with the conversation (#614): it sits on the bubble with what it says right now. The
 * bubble has the thick rim of the one on the bar, red before something is deleted.
 * @param props - Component props, see {@link SpeakingChameleonProps}
 * @returns The chameleon and its bubble
 */
const SpeakingChameleon = ({ saying, children, passedLimit, onPress, onDecide, onUndo, onSetUp }: SpeakingChameleonProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const styles = createStyles(colors);
    const isLoss = saying.kind === 'asking' && saying.isDeleting;
    const isHappy = saying.kind === 'answer' && (saying.answer?.lines.length ?? 0) > 0 && !saying.answer?.isUndone;
    const says = (text: string): ReactElement => <Text style={styles.says} testID="conversation-says">{text}</Text>;
    const setUp = onSetUp ? <Button title={t(saying.kind === 'setup' ? 'setUp' : 'settings')} onPress={onSetUp} compact testID="conversation-set-up" /> : null;

    const renderSaying = (): ReactElement => {
        switch (saying.kind) {
            case 'greeting':
                return says(t('typing'));
            case 'setup':
                return (
                    <>
                        {says(t(saying.missing === 'key' ? 'setupKey' : 'setupModel'))}
                        {saying.missing === 'key' ? <Text style={styles.small}>{t('setupKeyHint')}</Text> : null}
                    </>
                );
            case 'listening':
                return <>{says(t('listening'))}<SoundWave color={colors.primary} /></>;
            case 'working':
                return says(t('working'));
            case 'asking': {
                const { line, question } = saying;
                return (
                    <>
                        {says(question)}
                        {line.label || line.value ? <ToolLines lines={[line]} isParted /> : null}
                        <View style={styles.buttons}>
                            <Button title={t('common:cancel')} onPress={() => onDecide(false)} variant="secondary" compact style={styles.button} testID="conversation-no" />
                            <Button title={t(isLoss ? 'delete' : 'yes')} onPress={() => onDecide(true)} variant={isLoss ? 'danger' : 'primary'} compact style={styles.button} testID="conversation-yes" />
                        </View>
                    </>
                );
            }
            case 'remark':
                return says(t(saying.says));
            case 'answer': {
                const { answer } = saying;
                if (!answer) return says(t('cancelled'));
                return (
                    <>
                        {says(answer.isUndone ? t('undone') : answer.text)}
                        {answer.isTrouble && answer.lines.length > 0 ? <Text style={styles.small}>{t('alreadyDone')}</Text> : null}
                        <ToolLines lines={answer.lines} isParted isUndone={answer.isUndone} canUnfold />
                        {passedLimit === null ? null : <Text style={styles.small} testID="conversation-limit">{t('passedLimit', { limit: formatDollars(passedLimit, language) })}</Text>}
                        {onUndo ? <Button title={t('undo')} onPress={onUndo} variant="secondary" compact testID="conversation-undo" /> : null}
                    </>
                );
            }
        }
    };

    return (
        <View>
            <View style={styles.above}>
                <SittingChameleon isAwake={false} isHappy={isHappy} onPress={onPress} testID="conversation-chameleon" />
                <View style={styles.beside}>{children}</View>
            </View>
            <View style={[styles.bubble, isLoss ? styles.loss : null]} accessibilityLiveRegion="polite" testID="conversation-bubble">
                {renderSaying()}
                {setUp}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    above: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 8,
        paddingLeft: 14,
        marginBottom: -FEET_IN_RIM,
        zIndex: 1,
    },
    beside: {
        flex: 1,
        paddingBottom: 12,
    },
    bubble: {
        backgroundColor: colors.surface,
        borderWidth: BUBBLE_RIM,
        borderColor: colors.bubbleEdge,
        borderRadius: 34,
        padding: 16,
        gap: 12,
    },
    loss: {
        borderColor: colors.errorText,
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
    },
    button: {
        flex: 1,
    },
});

export default SpeakingChameleon;
