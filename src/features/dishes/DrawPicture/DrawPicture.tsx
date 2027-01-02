/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { startPictureRun } from '@core/ai';
import { NO_AI_SETTINGS, loadAiSettings, onAiSettingsChange } from '@core/storage';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import { usePictureRun } from '@shared/usePictureRun';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './DrawPicture.i18n';

/** Props of {@link DrawPicture}. */
export interface DrawPictureProps {
    /** The dish, or null while it is not saved yet. */
    dishId: number | null;
    hasPicture: boolean;
}

/**
 * Under the dish's name in its editor: a button that has the user's own AI draw its picture (#615), or, without a key, a word on
 * how Claude can.
 * @param props - Component props, see {@link DrawPictureProps}
 * @returns The button or the hint
 */
const DrawPicture = ({ dishId, hasPicture }: DrawPictureProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const run = usePictureRun();
    const [settings, setSettings] = useState(NO_AI_SETTINGS);
    // The dish whose picture was asked for here, for what is said afterwards.
    const [askedFor, setAskedFor] = useState<number | null>(null);
    useEffect(() => {
        void loadAiSettings().then(setSettings);
        return onAiSettingsChange(setSettings);
    }, []);

    const { key, chatModel, imageModel } = settings.access[settings.provider];
    if (!key || !(imageModel ?? chatModel) || dishId === null) return <Text style={styles.hint}>{t('hint')}</Text>;

    const isMine = askedFor === dishId;
    const draw = (): void => {
        setAskedFor(dishId);
        void startPictureRun([dishId]);
    };
    return (
        <View style={styles.container}>
            <Button
                title={run.dishId === dishId ? t('drawing') : t(hasPicture ? 'again' : 'draw')}
                onPress={draw}
                variant="secondary"
                compact
                // One at a time, also while the missing ones are drawn.
                disabled={run.isRunning}
                testID="dish-draw-picture"
            />
            {isMine && !run.isRunning ? <Text style={styles.hint} accessibilityLiveRegion="polite" testID="dish-draw-result">{t(run.drawn > 0 ? 'waits' : 'failed')}</Text> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        gap: 8,
        marginTop: 12,
    },
    hint: {
        ...TEXT.secondary,
        color: colors.textMuted,
        marginTop: 8,
    },
});

export default DrawPicture;
