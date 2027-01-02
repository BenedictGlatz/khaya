/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { costOf, fetchModels, formatDollars, CENT, startPictureRun, stopPictureRun } from '@core/ai';
import { TYPICAL_PICTURE_TOKENS } from '@core/constants';
import { loadAllDishes } from '@core/storage';
import type { AiAccess } from '@core/storage';
import { confirmAlert } from '@core/utils/confirmAlert';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import Card from '@shared/Card';
import ProgressBar from '@shared/ProgressBar';
import SectionHeader from '@shared/SectionHeader';
import { usePictureRun } from '@shared/usePictureRun';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './DishPictureRun.i18n';

/** Props of {@link DishPictureRun}. */
export interface DishPictureRunProps {
    /** The provider, whose prices say what it will cost. */
    access: AiAccess;
}

/**
 * Draws the pictures of all dishes that have none, with the user's own AI (#615). What it costs is said before.
 * @param props - Component props, see {@link DishPictureRunProps}
 * @returns The section
 */
const DishPictureRun = ({ access }: DishPictureRunProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t, language } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);
    const run = usePictureRun();
    const [missing, setMissing] = useState<number[] | null>(null);

    // Counted again with each picture.
    useEffect(() => {
        let active = true;
        void loadAllDishes().then(dishes => {
            if (active) setMissing(dishes.filter(({ image, pendingImage }) => !image && !pendingImage).map(({ id }) => id));
        });
        return () => { active = false; };
    }, [run.drawn, run.isRunning]);

    const ask = async (): Promise<void> => {
        if (!missing) return;
        const models = await fetchModels(access);
        const price = models.ok ? models.value.find(({ id }) => id === (access.imageModel ?? access.chatModel))?.price ?? null : null;
        const each = costOf(price, TYPICAL_PICTURE_TOKENS);
        const cost = each === null ? t('confirmNoCost') : t('confirmCost', { amount: formatDollars(Math.max(CENT, each * missing.length), language) });
        confirmAlert(t('confirmTitle', { count: missing.length }), cost, () => { void startPictureRun(missing); }, t('draw'), { danger: false });
    };

    const result = (): string | null => {
        if (run.isRunning || run.total === 0) return null;
        if (run.problem) return t('problem');
        return run.drawn > 0 ? t('finished', { count: run.drawn }) : run.done > 0 ? t('nothing') : null;
    };
    const said = result();

    return (
        <View style={settingsPageStyles.section}>
            <SectionHeader title={t('title')} />
            <Card style={styles.card}>
                {run.isRunning ? (
                    <>
                        <View style={styles.row}>
                            <Text style={[shared.cardRowTitle, styles.text]} testID="pictures-running">{t('running', { done: Math.min(run.total, run.done + 1), total: run.total })}</Text>
                            <Button title={t('stop')} onPress={stopPictureRun} variant="secondary" compact testID="pictures-stop" />
                        </View>
                        <ProgressBar progress={run.done / run.total} />
                    </>
                ) : (
                    <View style={styles.row}>
                        <Text style={[shared.cardRowTitle, styles.text]} testID="pictures-missing">{missing?.length === 0 ? t('none') : missing ? t('missing', { count: missing.length }) : ''}</Text>
                        {missing && missing.length > 0 ? <Button title={t('draw')} onPress={() => { void ask(); }} disabled={!access.chatModel && !access.imageModel} compact testID="pictures-draw" /> : null}
                    </View>
                )}
                {said ? <Text style={styles.result} accessibilityLiveRegion="polite" testID="pictures-result">{said}</Text> : null}
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 12,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    text: {
        flex: 1,
    },
    result: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
});

export default DishPictureRun;
