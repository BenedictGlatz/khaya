/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MAX_UNITS_PER_DAY } from '@core/training';
import type { TrainingDay } from '@core/training';
import { PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import PopupMenu from '../PopupMenu';
import type { MenuEntry } from '../PopupMenu';
import type { MenuAnchor } from '../PopupMenu/useMenuAnchor';
import strings from './PlanSheet.i18n';

const MENU_WIDTH = 262;
const MARK_SIZE = 24;

/** Props of {@link UnitsMenu}. */
export interface UnitsMenuProps {
    /** Where it was opened, or null while it is closed. */
    anchor: MenuAnchor | null;
    /** The day it is about: a weekday, or "Day 3" of a rhythm. */
    title: string;
    /** Every training of the plan, and the ids of those on the day in their order. */
    days: readonly TrainingDay[];
    chosen: readonly string[];
    /** Whether the last one can be taken away too: a weekday can be a rest day, a day of a rhythm needs a training. */
    canBeEmpty: boolean;
    onToggle: (dayId: string) => void;
    onNew: () => void;
    onClose: () => void;
}

/**
 * The trainings of one day: numbers say their order, a tap adds one at the end or takes it away. With four the others are grey.
 * @param props - Component props, see {@link UnitsMenuProps}
 * @returns The menu, or nothing while it is closed
 */
const UnitsMenu = ({ anchor, title, days, chosen, canBeEmpty, onToggle, onNew, onClose }: UnitsMenuProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const isFull = chosen.length >= MAX_UNITS_PER_DAY;
    const placeOf = (day: TrainingDay): number => (chosen.includes(day.id) ? chosen.indexOf(day.id) : days.length);
    const ordered = [...days].sort((one, other) => placeOf(one) - placeOf(other));

    const entries: MenuEntry[] = ordered.map(day => {
        const place = chosen.indexOf(day.id);
        const isChosen = place >= 0;
        return {
            key: day.id,
            label: day.name,
            checked: isChosen,
            disabled: isChosen ? !canBeEmpty && chosen.length === 1 : isFull,
            mark: isChosen
                ? <View style={[styles.mark, styles.number]}><Text style={styles.numberText}>{place + 1}</Text></View>
                : <View style={[styles.mark, styles.ring]} />,
            onPress: () => onToggle(day.id),
            testID: `unit-${days.indexOf(day) + 1}`,
        };
    });
    if (!isFull) {
        entries.push({ key: 'new', label: t('newTraining'), tone: 'accent', hasDivider: entries.length > 0, mark: <PlusIcon color={colors.primaryText} size={20} strokeWidth={2.8} />, onPress: onNew, testID: 'unit-new' });
    }
    return (
        <PopupMenu
            anchor={anchor}
            title={title}
            detail={t('chosen', { count: chosen.length, max: MAX_UNITS_PER_DAY })}
            isDetailStrong={isFull}
            entries={entries}
            width={MENU_WIDTH}
            onClose={onClose}
            testID="units-menu"
        />
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    mark: { width: MARK_SIZE, height: MARK_SIZE, borderRadius: MARK_SIZE / 2, alignItems: 'center', justifyContent: 'center' },
    number: { backgroundColor: colors.primary },
    numberText: { ...TEXT.link, fontSize: 14, color: colors.onPrimary },
    ring: { borderWidth: 2, borderColor: colors.textMuted },
});

export default UnitsMenu;
