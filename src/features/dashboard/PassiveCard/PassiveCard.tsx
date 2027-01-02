/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ISODate } from '@core/storage/types';
import type { TrackingChoiceCard } from '@core/utils/homeCards';
import type { StressLevel } from '@core/utils/stress';
import type { SaunaState } from '@features/dashboard/useSauna';
import type { WaterState } from '@features/dashboard/useWater';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { AlcoholItem, SaunaItem, SleepItem, StepsItem, StressItem, TickItem, WaterItem } from './passiveItems';
import strings from './PassiveCard.i18n';

/** Props of {@link PassiveCard}. */
export interface PassiveCardProps {
    /** What goes by itself, in the user's order. */
    cards: readonly TrackingChoiceCard[];
    today: ISODate;
    water: WaterState;
    sauna: SaunaState;
    /** Today's stress, or undefined while it is not rated. */
    stressLevel: StressLevel | undefined;
    onOpenStress: () => void;
    /** Opens the settings of the cards. */
    onAdjust: () => void;
}

/**
 * Everything that goes by itself, in one card of Start (#612): a tick each, which a tap takes away.
 * @param props - Component props, see {@link PassiveCardProps}
 * @returns The card
 */
const PassiveCard = ({ cards, today, water, sauna, stressLevel, onOpenStress, onAdjust }: PassiveCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);

    const renderItem = (card: TrackingChoiceCard): ReactElement => {
        switch (card) {
            case 'water': return <WaterItem key={card} today={today} water={water} />;
            case 'steps': return <StepsItem key={card} today={today} />;
            case 'sleep': return <SleepItem key={card} today={today} />;
            case 'alcohol': return <AlcoholItem key={card} today={today} />;
            case 'stress': return <StressItem key={card} level={stressLevel} onOpen={onOpenStress} />;
            case 'sauna': return <SaunaItem key={card} sauna={sauna} />;
            default: return <TickItem key={card} card={card} today={today} />;
        }
    };

    return (
        <View testID="passive-card">
            <SectionHeader title={t('title')} actionLabel={t('adjust')} onAction={onAdjust} actionTestID="passive-adjust" />
            <Card style={styles.card}>
                <View style={styles.chips}>{cards.map(renderItem)}</View>
                <Text style={styles.hint}>{t('hint')}</Text>
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 12,
    },
    chips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: 8,
    },
    hint: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
});

export default PassiveCard;
