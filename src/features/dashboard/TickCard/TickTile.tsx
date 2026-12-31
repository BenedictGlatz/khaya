import React from 'react';
import type { ReactElement } from 'react';
import Tile from '@features/dashboard/Tile';
import { useTick } from '@features/dashboard/useTick';
import { useTranslations } from '@i18n/useTranslations';
import CheckCircle from '@shared/CheckCircle';
import { useTheme } from '@theme/ThemeContext';
import type { TickCardProps } from './TickCard';
import { TickIcon } from './tickArt';
import strings from './TickCard.i18n';

/**
 * A card that is one tick a day, as a small tile (#557, #568): its icon, how the day stands, and the tick. A tap beside it
 * opens the card's settings.
 * @param props - Component props, see {@link TickCardProps}
 * @returns The tile
 */
const TickTile = ({ card, today, isPassive, onOpenSettings }: TickCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const { state, toggle } = useTick(today, card, isPassive);
    const isOn = state === 'done' || state === 'assumed';
    const notes = {
        open: t('common:stillOpen'), assumed: t('common:byItself'),
        done: t(card === 'smoking' ? 'smokeFree' : 'done'), missed: t(card === 'smoking' ? 'smokedShort' : 'common:notToday'),
    };
    return (
        <Tile
            title={t(card)}
            valueIcon={<TickIcon card={card} color={isOn ? colors.primaryText : colors.textMuted} />}
            note={notes[state]}
            noteAccent={state === 'done'}
            action={<CheckCircle checked={isOn} onToggle={toggle} label={t(`${card}Tick`)} isAssumed={state === 'assumed'} quiet={state === 'missed'} testID={`${card}-tile-tick`} />}
            onPress={onOpenSettings}
            testID={`${card}-tile`}
        />
    );
};

export default TickTile;
