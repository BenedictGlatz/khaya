import React, { useState } from 'react';
import type { ReactElement } from 'react';
import type { ISODate } from '@core/storage/types';
import { stepsProgress } from '@core/utils/steps';
import StepsSheet from '@features/dashboard/StepsSheet';
import CheckCircle from '@shared/CheckCircle';
import { useAssumption } from '@features/dashboard/useAssumption';
import Tile from '@features/dashboard/Tile';
import { useSteps } from '@features/dashboard/useSteps';
import { useTranslations } from '@i18n/useTranslations';
import strings from './StepsCard.i18n';

/** Props of {@link StepsTile}. */
export interface StepsTileProps {
    today: ISODate;
    /** The goal counts as reached while nothing is known of the day (#565). */
    isPassive?: boolean;
}

/**
 * The steps as a tile (#542): today's, and what is missing as steps or as cycling. A tap opens the sheet to enter them.
 * @param props - Component props, see {@link StepsTileProps}
 * @returns The tile
 */
const StepsTile = ({ today, isPassive = false }: StepsTileProps): ReactElement => {
    const { t, language } = useTranslations(strings);
    const steps = useSteps(today);
    const [isOpen, setIsOpen] = useState(false);
    const day = steps.dayOf(today);
    const assumption = useAssumption(today, 'steps');
    // What was measured or entered always wins over the assumption.
    const isUnknown = isPassive && day.steps === 0 && day.cyclingMinutes === 0;
    const { isReached, missingSteps, missingMinutes } = stepsProgress(day, steps.goal);
    const sheet = <StepsSheet visible={isOpen} initialDate={today} steps={steps} onClose={() => setIsOpen(false)} />;
    if (isUnknown) {
        return (
            <>
                <Tile
                    title={t('title')}
                    value={(assumption.holds ? steps.goal : 0).toLocaleString(language)}
                    note={t(assumption.holds ? 'common:byItself' : 'common:notToday')}
                    action={<CheckCircle checked={assumption.holds} onToggle={assumption.toggle} label={t('walked')} isAssumed quiet testID="steps-tile-tick" />}
                    onPress={() => setIsOpen(true)}
                    testID="steps-tile"
                />
                {sheet}
            </>
        );
    }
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
            {sheet}
        </>
    );
};

export default StepsTile;
