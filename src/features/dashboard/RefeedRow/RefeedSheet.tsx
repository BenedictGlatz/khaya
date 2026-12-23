/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
import { refeedBalance, refeedChoices } from '@core/calculations';
import type { RefeedChoice } from '@core/calculations';
import { MAX_SAVED_REFEED_DAYS, REFEED_DAYS_EARNED, REFEED_MAX_PER_WEEK } from '@core/constants';
import { WEEKDAY_KEYS, formatDayMonthYear, fromLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import DayChips from '@shared/DayChips';
import SegmentedControl from '@shared/SegmentedControl';
import SheetHeader from '@shared/SheetHeader';
import StudyNote from '@shared/StudyNote';
import type { RefeedState } from '@shared/useGoalProfile';
import strings from './RefeedRow.i18n';

const DAYS_PER_ROW = 7;
const CHIP_GAP = 6;

type Mode = 'days' | 'week';

/** Props of {@link RefeedSheet}. */
export interface RefeedSheetProps {
    visible: boolean;
    refeed: RefeedState;
    onClose: () => void;
}

/**
 * The sheet that spends the saved refeed days (#446): the next two weeks to tap single days in, or
 * with seven saved the first day of a whole week, with what it costs. Each tap is stored at once.
 * @param props - Component props, see {@link RefeedSheetProps}
 * @returns The sheet
 */
const RefeedSheet = ({ visible, refeed, onClose }: RefeedSheetProps): ReactElement => (
    <BottomSheet visible={visible} onClose={onClose} testID="refeed-sheet">
        {/* Worked out only while it shows. */}
        {visible ? <SheetContent refeed={refeed} onClose={onClose} /> : null}
    </BottomSheet>
);

const SheetContent = ({ refeed, onClose }: Omit<RefeedSheetProps, 'visible'>): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [chosenMode, setChosenMode] = useState<Mode>('days');

    const balance = refeedBalance(refeed.plan);
    const choices = refeedChoices(refeed.plan);
    const canTakeWeek = choices.some(choice => choice.canTakeWeek);
    // A week taken leaves only single days to choose, or to take back.
    const mode = canTakeWeek ? chosenMode : 'days';

    const next = balance.cutDaysUntilNext === 1
        ? t('nextTomorrow', { earned: REFEED_DAYS_EARNED })
        : t('nextIn', { earned: REFEED_DAYS_EARNED, days: balance.cutDaysUntilNext });
    const canTap = (choice: RefeedChoice): boolean => choice.taken || (mode === 'week' ? choice.canTakeWeek : choice.canTakeDay);
    const tap = (index: number): void => {
        const choice = choices[index];
        if (!choice || !canTap(choice)) return;
        if (choice.taken) refeed.takeBack(choice.date);
        else refeed.take(choice.date, mode === 'week');
    };
    const chips = choices.map((choice, index) => {
        const date = fromLocalISODate(choice.date);
        return {
            value: index,
            label: String(date.getDate()),
            accessibilityLabel: formatDayMonthYear(date),
            disabled: !canTap(choice),
            testID: `refeed-day-${index}`,
        };
    });
    const taken = choices.flatMap((choice, index) => (choice.taken ? [index] : []));

    return (
        <>
            <SheetHeader
                title={t('title')}
                subtitle={t('savedOf', { saved: balance.saved, max: MAX_SAVED_REFEED_DAYS })}
                onClose={onClose}
                closeTestID="refeed-sheet-close"
            />
            <View style={styles.content}>
                <Text style={styles.text} testID="refeed-next">{balance.isFull ? t('full') : next}</Text>
                {canTakeWeek ? (
                    <SegmentedControl<Mode>
                        options={[
                            { value: 'days', label: t('singleDays'), testID: 'refeed-mode-days' },
                            { value: 'week', label: t('wholeWeek'), testID: 'refeed-mode-week' },
                        ]}
                        selected={mode}
                        onSelect={setChosenMode}
                        stretch
                    />
                ) : null}
                <View style={styles.days}>
                    <View style={styles.weekdays}>
                        {choices.slice(0, DAYS_PER_ROW).map(choice => (
                            <Text key={choice.date} style={styles.weekday}>
                                {t(`common:weekday_${WEEKDAY_KEYS[fromLocalISODate(choice.date).getDay()] ?? 'sun'}`)}
                            </Text>
                        ))}
                    </View>
                    <DayChips days={chips.slice(0, DAYS_PER_ROW)} selected={taken} onSelect={tap} role="checkbox" />
                    <DayChips days={chips.slice(DAYS_PER_ROW)} selected={taken} onSelect={tap} role="checkbox" />
                </View>
                <Text style={styles.text}>{mode === 'week' ? t('chooseWeek') : t('chooseDays', { max: REFEED_MAX_PER_WEEK })}</Text>
                <Text style={styles.text}>{t('cost')}</Text>
                <Text style={styles.text}>{t('advice')}</Text>
                <StudyNote topic="refeed" />
            </View>
        </>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 4,
        paddingBottom: 16,
        gap: 14,
    },
    text: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    days: {
        gap: 8,
    },
    weekdays: {
        flexDirection: 'row',
        gap: CHIP_GAP,
    },
    weekday: {
        ...TEXT.label,
        flex: 1,
        textAlign: 'center',
        color: colors.textMuted,
    },
});

export default RefeedSheet;
