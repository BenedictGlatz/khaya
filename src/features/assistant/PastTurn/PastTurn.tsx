/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AiTurn } from '@core/storage';
import strings from '@features/assistant/assistantWords.i18n';
import SaidWords from '@features/assistant/SaidWords';
import ToolLines from '@features/assistant/ToolLines';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_PADDING, listItemSurface } from '@theme/surfaces';
import { FONT_FAMILY } from '@theme/typography';

/** Props of {@link PastTurn}. */
export interface PastTurnProps {
    turn: AiTurn;
    /** The photo that went with it, while the app still has it. */
    photo?: string;
    /** Takes its changes back; left out when they cannot be taken back any more. */
    onUndo?: () => void;
}

/**
 * A turn that is over: what the user said, what the chameleon answered, and what it changed (#614).
 * @param props - Component props, see {@link PastTurnProps}
 * @returns The turn
 */
const PastTurn = ({ turn, photo, onUndo }: PastTurnProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors, isDarkMode);
    const { answer } = turn;
    const hasAnswer = answer !== null && !answer.isTrouble;
    return (
        <View style={styles.turn} testID="past-turn">
            <SaidWords turn={turn} photo={photo} />
            <Text style={[styles.answer, hasAnswer ? null : styles.trouble]}>{answer?.text ?? t('cancelled')}</Text>
            {answer && answer.lines.length > 0 ? (
                <View style={styles.lines}>
                    <ToolLines lines={answer.lines} isUndone={answer.isUndone} canUnfold />
                    {onUndo ? <Button title={t('undo')} onPress={onUndo} variant="secondary" compact testID="past-undo" /> : null}
                </View>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    turn: {
        gap: 12,
    },
    answer: {
        fontFamily: FONT_FAMILY.display500,
        fontSize: 17,
        lineHeight: 23,
        color: colors.textSecondary,
        maxWidth: '94%',
    },
    trouble: {
        color: colors.textMuted,
    },
    lines: {
        ...listItemSurface(colors, isDarkMode),
        padding: LIST_ITEM_PADDING,
        gap: 12,
    },
});

export default PastTurn;
