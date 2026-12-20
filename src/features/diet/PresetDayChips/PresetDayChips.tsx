import React from 'react';
import type { ReactElement } from 'react';
import { WEEKDAY_KEYS } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import DayChips from '@shared/DayChips';
import type { PlannerDay } from '@features/diet/plannerWeek';
import strings from '@features/diet/CreatePresetPage/CreatePresetPage.i18n';

// The design's chips here are a little taller than elsewhere.
const CHIP_SIZE = 50;

/** Props of {@link PresetDayChips}. */
export interface PresetDayChipsProps {
    /** The week the preset is built over: its days in order, which name the chips. */
    week: PlannerDay[];
    /** Position of the chosen day, 0 to 6. */
    selected: number;
    /** Positions of the days that hold dishes already. */
    daysWithDishes: ReadonlySet<number>;
    onSelect: (index: number) => void;
}

/**
 * The seven days of a preset being built (#243), named after the displayed
 * week, with a dot on each day that holds dishes already.
 * @param props - Component props, see {@link PresetDayChipsProps}
 * @returns The row of chips
 */
const PresetDayChips = ({ week, selected, daysWithDishes, onSelect }: PresetDayChipsProps): ReactElement => {
    const { t } = useTranslations(strings);
    const days = week.map((day, index) => ({
        value: index,
        label: t(`common:weekday_${WEEKDAY_KEYS[day.weekday] ?? 'sun'}`),
        marked: daysWithDishes.has(index),
        testID: `preset-day-${index}`,
    }));
    return <DayChips days={days} selected={selected} onSelect={onSelect} size={CHIP_SIZE} role="tab" />;
};

export default PresetDayChips;
