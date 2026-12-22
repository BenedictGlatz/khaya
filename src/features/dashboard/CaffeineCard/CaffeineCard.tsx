/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import type { CaffeineIntake, CaffeineSettings } from '@core/calculations';
import Button from '@shared/Button';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import { PlusIcon } from '@shared/icons';
import CaffeineChart from '@features/dashboard/CaffeineChart';
import { useMomentLabel } from '@features/dashboard/useMomentLabel';
import strings from './CaffeineCard.i18n';

const PLUS_SIZE = 20;
// Below this the figure reads 0 mg.
const MIN_MG_FOR_CURVE = 0.5;

/** Props of {@link CaffeineCard}. */
export interface CaffeineCardProps {
    /** The caffeine in the body now, in mg. */
    mgInBody: number;
    /** The earliest bedtime it suggests, or null when it is low enough already. */
    bedtime: Date | null;
    /** What was taken lately, for the curve. */
    intakes: readonly CaffeineIntake[];
    /** The moment the amount is worked out for. */
    now: Date;
    settings: Readonly<CaffeineSettings>;
    /** Opens the sheet to log caffeine. */
    onAdd: () => void;
    /** Opens the settings with the half-life and the threshold. */
    onOpenSettings: () => void;
}

/**
 * Start's optional caffeine card (#332): how much is still in the body, its
 * curve over the day (#391), the earliest bedtime that suggests, and a button to
 * log some. With next to nothing in the body there is no curve to show.
 * @param props - Component props, see {@link CaffeineCardProps}
 * @returns The card
 */
const CaffeineCard = ({ mgInBody, bedtime, intakes, now, settings, onAdd, onOpenSettings }: CaffeineCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const momentLabel = useMomentLabel();

    return (
        <View testID="caffeine-card">
            <SectionHeader title={t('title')} actionLabel={t('adjust')} onAction={onOpenSettings} actionTestID="caffeine-settings" />
            <Card style={styles.card}>
                <View style={styles.amountRow}>
                    <View style={styles.amount}>
                        <Text style={styles.mg} testID="caffeine-mg">{t('mg', { mg: Math.round(mgInBody) })}</Text>
                        <Text style={styles.inBody}>{t('inBody')}</Text>
                    </View>
                    <Button
                        title={t('add')}
                        onPress={onAdd}
                        compact
                        icon={<PlusIcon color={colors.onPrimary} size={PLUS_SIZE} />}
                        testID="caffeine-add"
                    />
                </View>
                {mgInBody >= MIN_MG_FOR_CURVE ? <CaffeineChart intakes={intakes} now={now} bedtime={bedtime} settings={settings} /> : null}
                <View>
                    <Text style={[styles.bedtime, bedtime ? null : styles.bedtimeNow]} testID="caffeine-bedtime">
                        {bedtime ? t('bedFrom', { time: momentLabel(bedtime) }) : t('bedAnyTime')}
                    </Text>
                    <Text style={styles.note}>{t('estimate', { mg: settings.thresholdMg })}</Text>
                </View>
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 14,
    },
    amountRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    amount: {
        flex: 1,
        gap: 2,
    },
    mg: {
        ...TEXT.pageTitle,
        color: colors.text,
    },
    inBody: {
        ...TEXT.link,
        color: colors.textSecondary,
    },
    bedtime: {
        ...TEXT.listItem,
        color: colors.text,
    },
    bedtimeNow: {
        color: colors.primaryText,
    },
    note: {
        ...TEXT.label,
        color: colors.textMuted,
    },
});

export default CaffeineCard;
