import React from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { ISODate } from '@core/storage/types';
import { useAlcohol } from '@features/dashboard/useAlcohol';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import AlcoholDay from './AlcoholDay';
import strings from './AlcoholCard.i18n';

/** Props of {@link AlcoholCard} and its tile. */
export interface AlcoholCardProps {
    today: ISODate;
    /** Whether a day without an entry counts as one without alcohol (#565). */
    isPassive: boolean;
    /** Opens the card's settings. */
    onOpenSettings: () => void;
}

/**
 * Start's optional alcohol card (#568): today, a tap per drink, and the last seven days.
 * @param props - Component props, see {@link AlcoholCardProps}
 * @returns The card
 */
const AlcoholCard = ({ today, isPassive, onOpenSettings }: AlcoholCardProps): ReactElement => {
    const { t } = useTranslations(strings);
    const alcohol = useAlcohol(today, isPassive);
    return (
        <View testID="alcohol-card">
            <SectionHeader title={t('title')} actionLabel={t('settings')} onAction={onOpenSettings} actionTestID="alcohol-settings" />
            <Card><AlcoholDay alcohol={alcohol} /></Card>
        </View>
    );
};

export default AlcoholCard;
