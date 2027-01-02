/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CENT, formatDollars, isBelowCent, spendingOn, stepLimit } from '@core/ai';
import { AI_LIMIT_DOLLARS } from '@core/constants';
import { NO_AI_SPENDING, loadAiSpending, onAiSpendingChange, updateAiSpending } from '@core/storage';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import SettingHint from '@shared/SettingHint';
import Stepper from '@shared/Stepper';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './AiSpending.i18n';

/** Props of {@link AiSpending}. */
export interface AiSpendingProps {
    /** Whether the provider is known to tell no price for the chosen model. */
    isUnpriced: boolean;
}

/**
 * What the AI chat cost this month on this device, and the limit after which the chameleon says so (#613).
 * @param props - Component props, see {@link AiSpendingProps}
 * @returns The section
 */
const AiSpending = ({ isUnpriced }: AiSpendingProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t, language } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);
    const [stored, setStored] = useState(NO_AI_SPENDING);

    // The chameleon sits on this page too, so a turn may end while it is open.
    useEffect(() => {
        let active = true;
        const stopListening = onAiSpendingChange(setStored);
        void loadAiSpending().then(spending => { if (active) setStored(spending); });
        return () => {
            active = false;
            stopListening();
        };
    }, []);

    const { limit, dollars, hasUnpriced } = spendingOn(stored, new Date());
    const isIncomplete = hasUnpriced || isUnpriced;

    const spent = (): string => {
        if (isBelowCent(dollars)) return t('below', { amount: formatDollars(CENT, language) });
        if (dollars > 0) return t('about', { amount: formatDollars(dollars, language) });
        return isIncomplete ? t('unknown') : formatDollars(0, language);
    };

    const step = (direction: 1 | -1): void => {
        void updateAiSpending(spending => ({ ...spending, limit: stepLimit(spending.limit, direction) }));
    };

    return (
        <View style={settingsPageStyles.section}>
            <SectionHeader title={t('title')} />
            <Card style={settingsPageStyles.rowsCard}>
                <View style={[shared.cardRow, shared.cardRowInline]}>
                    <View style={shared.cardRowText}>
                        <Text style={shared.cardRowTitle}>{t('month')}</Text>
                        <SettingHint style={shared.cardRowHint}>{t('monthHint')}</SettingHint>
                    </View>
                    <Text style={styles.amount} testID="ai-spent">{spent()}</Text>
                </View>
                <View style={[shared.cardRow, shared.cardRowInline, shared.cardRowDivider]}>
                    <View style={shared.cardRowText}>
                        <Text style={shared.cardRowTitle}>{t('limit')}</Text>
                        <SettingHint style={shared.cardRowHint}>{t('limitHint')}</SettingHint>
                    </View>
                    <Stepper
                        value={limit === null ? t('off') : formatDollars(limit, language)}
                        onDecrease={() => step(-1)}
                        onIncrease={() => step(1)}
                        decreaseLabel={t('less')}
                        increaseLabel={t('more')}
                        canDecrease={limit !== null}
                        canIncrease={limit === null || limit < AI_LIMIT_DOLLARS.max}
                        testID="ai-limit"
                    />
                </View>
            </Card>
            {isIncomplete ? <Text style={styles.note} testID="ai-no-prices">{t('noPrices')}</Text> : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    amount: {
        ...TEXT.button,
        color: colors.text,
    },
    note: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        marginTop: 12,
        marginHorizontal: 6,
    },
});

export default AiSpending;
