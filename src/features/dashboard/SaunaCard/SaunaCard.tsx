import React from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import type { SaunaState } from '@features/dashboard/useSauna';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import SaunaDay from './SaunaDay';
import strings from './SaunaCard.i18n';

/** Props of {@link SaunaCard}. */
export interface SaunaCardProps {
    sauna: SaunaState;
    /** Opens the settings with the usual session and the weekly days. */
    onOpenSettings: () => void;
}

/**
 * Start's optional sauna card (#433): whether today is a sauna day, how long and how hot, and the
 * water that costs, which the water goal takes up.
 * @param props - Component props, see {@link SaunaCardProps}
 * @returns The card
 */
const SaunaCard = ({ sauna, onOpenSettings }: SaunaCardProps): ReactElement => {
    const { t } = useTranslations(strings);
    return (
        <View testID="sauna-card">
            <SectionHeader title={t('title')} actionLabel={t('settings')} onAction={onOpenSettings} actionTestID="sauna-settings" />
            <Card><SaunaDay sauna={sauna} testIDPrefix="sauna" /></Card>
        </View>
    );
};

export default SaunaCard;
