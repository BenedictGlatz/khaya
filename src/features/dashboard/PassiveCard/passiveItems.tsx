// The things on the card that goes by itself (#612). A tap takes the tick away at once. Where the answer changes points or a
// value, it also opens the sheet to say what it was instead, which can be closed without an answer.
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import type { ISODate } from '@core/storage/types';
import { hoursAndMinutes, nightOf, sleepMinutes } from '@core/utils/sleep';
import { stepsProgress } from '@core/utils/steps';
import type { StressLevel } from '@core/utils/stress';
import type { TickCardKey } from '@core/utils/tickCards';
import { formatLitres } from '@core/utils/water';
import AlcoholSheet from '@features/dashboard/AlcoholCard/AlcoholSheet';
import SleepSheet from '@features/dashboard/SleepSheet';
import StepsSheet from '@features/dashboard/StepsSheet';
import scaleStrings from '@features/dashboard/StressScale/StressScale.i18n';
import WaterAmountSheet from '@features/dashboard/WaterAmountSheet';
import { useAlcohol } from '@features/dashboard/useAlcohol';
import { useAssumption } from '@features/dashboard/useAssumption';
import type { SaunaState } from '@features/dashboard/useSauna';
import { useSmokeFreeBonus } from '@features/dashboard/useSmokeFreeBonus';
import { useSleep } from '@features/dashboard/useSleep';
import { useSteps } from '@features/dashboard/useSteps';
import { useTick } from '@features/dashboard/useTick';
import type { WaterState } from '@features/dashboard/useWater';
import { useTranslations } from '@i18n/useTranslations';
import PassiveChip from './PassiveChip';
import strings from './PassiveCard.i18n';

/**
 * The steps: the goal, until a number is measured or entered.
 * @param props - Component props
 * @param props.today - Today
 * @returns The chip and its sheet
 */
export const StepsItem = ({ today }: { today: ISODate }): ReactElement => {
    const { t, language } = useTranslations(strings);
    const steps = useSteps(today);
    const assumption = useAssumption(today, 'steps');
    const [isOpen, setIsOpen] = useState(false);
    const day = steps.dayOf(today);
    const isKnown = day.steps > 0 || day.cyclingMinutes > 0;
    const press = (): void => {
        if (!isKnown) assumption.toggle();
        if (isKnown || assumption.holds) setIsOpen(true);
    };
    const known = day.steps > 0 ? day.steps.toLocaleString(language) : t('cycled', { minutes: day.cyclingMinutes });
    return (
        <>
            <PassiveChip
                name={t('steps')} isOn={isKnown ? stepsProgress(day, steps.goal).isReached : assumption.holds}
                value={isKnown ? known : undefined} onPress={press} testID="passive-steps"
            />
            <StepsSheet visible={isOpen} initialDate={today} steps={steps} onClose={() => setIsOpen(false)} />
        </>
    );
};

/**
 * The water: the goal, until the user says how much it was.
 * @param props - Component props
 * @param props.today - Today
 * @param props.water - The day's water
 * @returns The chip and its sheet
 */
export const WaterItem = ({ today, water }: { today: ISODate; water: WaterState }): ReactElement => {
    const { t, language } = useTranslations(strings);
    const assumption = useAssumption(today, 'water');
    const [isOpen, setIsOpen] = useState(false);
    // Glasses from a time when the card was active say nothing while the tick is there.
    const isKnown = !assumption.holds && water.glasses > 0;
    const press = (): void => {
        if (!isKnown) assumption.toggle();
        if (isKnown || assumption.holds) setIsOpen(true);
    };
    return (
        <>
            <PassiveChip
                name={t('water')} isOn={isKnown ? water.glasses >= water.goal : assumption.holds}
                value={isKnown ? t('litres', { litres: formatLitres(water.glasses, language) }) : undefined} onPress={press} testID="passive-water"
            />
            <WaterAmountSheet visible={isOpen} water={water} onClose={() => setIsOpen(false)} />
        </>
    );
};

/**
 * The sleep: the usual bedtime, until a night is entered.
 * @param props - Component props
 * @param props.today - Today
 * @returns The chip and its sheet
 */
export const SleepItem = ({ today }: { today: ISODate }): ReactElement => {
    const { t } = useTranslations(strings);
    const sleep = useSleep(today, true);
    const [isOpen, setIsOpen] = useState(false);
    const night = nightOf(sleep.dayOf(today));
    return (
        <>
            <PassiveChip
                name={t('sleep')} isOn={night !== null || sleep.assumedBedtime !== null}
                value={night ? t('hours', hoursAndMinutes(sleepMinutes(night))) : undefined} onPress={() => setIsOpen(true)} testID="passive-sleep"
            />
            <SleepSheet visible={isOpen} initialDate={today} sleep={sleep} onClose={() => setIsOpen(false)} />
        </>
    );
};

/**
 * The alcohol: none, until a drink is logged.
 * @param props - Component props
 * @param props.today - Today
 * @returns The chip and its sheet
 */
export const AlcoholItem = ({ today }: { today: ISODate }): ReactElement => {
    const { t } = useTranslations(strings);
    const alcohol = useAlcohol(today, true);
    const [isOpen, setIsOpen] = useState(false);
    const count = alcohol.today.drinks.length;
    return (
        <>
            <PassiveChip name={t('alcohol')} isOn={count === 0} value={count > 0 ? t('drinks', { count }) : undefined} onPress={() => setIsOpen(true)} testID="passive-alcohol" />
            <AlcoholSheet visible={isOpen} alcohol={alcohol} onClose={() => setIsOpen(false)} />
        </>
    );
};

/**
 * The stress: an ordinary day, until it is rated.
 * @param props - Component props
 * @param props.level - Today's level, or undefined while it is not rated
 * @param props.onOpen - Opens the sheet to rate it
 * @returns The chip
 */
export const StressItem = ({ level, onOpen }: { level: StressLevel | undefined; onOpen: () => void }): ReactElement => {
    const { t } = useTranslations(strings);
    const { t: tScale } = useTranslations(scaleStrings);
    return <PassiveChip name={t('stress')} isOn isAssumed={level === undefined} value={level === undefined ? t('usual') : tScale(`level_${level}`)} onPress={onOpen} testID="passive-stress" />;
};

/**
 * The sauna: on the weekly days by itself.
 * @param props - Component props
 * @param props.sauna - Today's sauna
 * @returns The chip
 */
export const SaunaItem = ({ sauna }: { sauna: SaunaState }): ReactElement => {
    const { t } = useTranslations(strings);
    return <PassiveChip name={t('sauna')} isOn={sauna.isOn} onPress={sauna.toggle} testID="passive-sauna" />;
};

/**
 * What is a yes or a no: contacts, sunscreen, smoke-free.
 * @param props - Component props
 * @param props.card - Which of them
 * @param props.today - Today
 * @returns The chip
 */
export const TickItem = ({ card, today }: { card: TickCardKey; today: ISODate }): ReactElement => {
    const { t } = useTranslations(strings);
    const { state, toggle } = useTick(today, card, true);
    // After a smoke-free month the tree gets points back, once (#568).
    const bonus = useSmokeFreeBonus(today);
    const smokingValue = (): string | undefined => {
        if (state === 'missed') return t('smoked');
        return bonus === null ? undefined : t('bonus', { count: bonus });
    };
    return <PassiveChip name={t(card)} isOn={state !== 'missed'} value={card === 'smoking' ? smokingValue() : undefined} onPress={toggle} testID={`passive-${card}`} />;
};
