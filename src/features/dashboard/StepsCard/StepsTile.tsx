import React, { useState } from 'react';
import type { ReactElement } from 'react';
import type { ISODate } from '@core/storage/types';
import { stepsProgress } from '@core/utils/steps';
import StepsSheet from '@features/dashboard/StepsSheet';
import Tile from '@features/dashboard/Tile';
import { useSteps } from '@features/dashboard/useSteps';
import { useTranslations } from '@i18n/useTranslations';
import strings from './StepsCard.i18n';

/** Props of {@link StepsTile}. */
export interface StepsTileProps {
    today: ISODate;
}

/**
 * The steps as a tile (#542): today's, and what is missing as steps or as cycling. A tap opens the sheet to enter them.
 * @param props - Component props, see {@link StepsTileProps}
 * @returns The tile
 */
const StepsTile = ({ today }: StepsTileProps): ReactElement => {
    const { t, language } = useTranslations(strings);
    const steps = useSteps(today);
    const [isOpen, setIsOpen] = useState(false);
    const day = steps.dayOf(today);
    const { isReached, missingSteps, missingMinutes } = stepsProgress(day, steps.goal);
    return (
        <>
            <Tile
                title={t('title')}
                value={day.steps.toLocaleString(language)}
                note={isReached ? t('reached') : t('missingShort', { steps: missingSteps.toLocaleString(language), minutes: missingMinutes })}
                noteLines={2}
                noteAccent={isReached}
                onPress={() => setIsOpen(true)}
                testID="steps-tile"
            />
            <StepsSheet visible={isOpen} initialDate={today} steps={steps} onClose={() => setIsOpen(false)} />
        </>
    );
};

export default StepsTile;
