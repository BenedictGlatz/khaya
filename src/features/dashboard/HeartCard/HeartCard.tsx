import React from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { ISODate } from '@core/storage/types';
import { useHeart } from '@features/dashboard/useHeart';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import HeartDetails from './HeartDetails';
import strings from './HeartCard.i18n';

/** Props of {@link HeartCard} and its tile. */
export interface HeartCardProps {
    today: ISODate;
}

/**
 * Start's optional heart card (#556): how the pulse develops over weeks, compared only with the user's own values.
 * @param props - Component props, see {@link HeartCardProps}
 * @returns The card
 */
const HeartCard = ({ today }: HeartCardProps): ReactElement => {
    const { t } = useTranslations(strings);
    const heart = useHeart(today);
    return (
        <View testID="heart-card">
            <SectionHeader title={t('title')} />
            <Card><HeartDetails heart={heart} /></Card>
        </View>
    );
};

export default HeartCard;
