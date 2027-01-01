/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { loadCardSetupSeen, saveCardSetupSeen } from '@core/storage';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import Card from '@shared/Card';
import ChameleonBadge from '@shared/ChameleonBadge';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './CardSetupNote.i18n';

const BADGE_SIZE = 44;

/** Props of {@link CardSetupNote}. */
export interface CardSetupNoteProps {
    onOpen: () => void;
}

/**
 * Tells whoever had a profile before the new cards about them, once (#566). It goes for good with either button.
 * @param props - Component props, see {@link CardSetupNoteProps}
 * @returns The note, or nothing once it was answered
 */
const CardSetupNote = ({ onOpen }: CardSetupNoteProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const [isSeen, setIsSeen] = useState(true);
    useLoadWhenShown(useCallback(() => { void loadCardSetupSeen().then(setIsSeen); }, []));
    if (isSeen) return null;
    return (
        <Card style={styles.card} testID="card-setup-note">
            <View style={styles.heading}>
                <ChameleonBadge size={BADGE_SIZE} scene="front" color={colors.primary} washColor={colors.primarySoft} />
                <Text style={styles.title}>{t('title')}</Text>
            </View>
            <Text style={styles.text}>{t('text')}</Text>
            <View style={styles.buttons}>
                <Button
                    compact
                    variant="ghost"
                    title={t('later')}
                    onPress={() => {
                        setIsSeen(true);
                        void saveCardSetupSeen();
                    }}
                    testID="card-setup-later"
                />
                <Button compact title={t('open')} onPress={onOpen} testID="card-setup-open" />
            </View>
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
        flex: 1,
    },
    text: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    buttons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 8,
    },
});

export default CardSetupNote;
