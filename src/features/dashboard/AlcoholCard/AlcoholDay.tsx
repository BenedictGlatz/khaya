/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WEEKDAY_KEYS, fromLocalISODate } from '@core/utils/dates';
import type { AlcoholState } from '@features/dashboard/useAlcohol';
import { useTreeOnStart } from '@features/dashboard/useTreeOnStart';
import { useTranslations } from '@i18n/useTranslations';
import CheckCircle from '@shared/CheckCircle';
import IconButton from '@shared/IconButton';
import { MinusIcon } from '@shared/icons';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import DrinkButtons from './DrinkButtons';
import { useDrinksText } from './useDrinksText';
import strings from './AlcoholCard.i18n';

const DOT = 11;
// Beyond these the number is written instead, so that the days stay in one line.
const MAX_DOTS = 3;

/** Props of {@link AlcoholDay}. */
export interface AlcoholDayProps {
    alcohol: AlcoholState;
}

/**
 * What the alcohol card holds, also in the tile's sheet (#568): today with a tick for none or the drinks logged, the buttons
 * to log one, and the last seven days with the alcohol in them. It says the risk by the DGE, and blames nobody.
 * @param props - Component props, see {@link AlcoholDayProps}
 * @returns The content
 */
const AlcoholDay = ({ alcohol }: AlcoholDayProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const drinksText = useDrinksText();
    const { state, week, count, grams, risk } = alcohol;
    const status = { open: t('common:stillOpen'), done: t('noted'), assumed: t('assumed'), missed: null }[state];
    const isRisky = risk === 'moderate' || risk === 'high';

    const hasTree = Boolean(useTreeOnStart()?.planting);
    // Only when alcohol changes something, or would have: a day without any counts in full whatever the week was.
    const treeText = (): string | null => {
        if (!hasTree || !isRisky && alcohol.dayShare === 1) return null;
        if (alcohol.dayShare === 1) return t('treeFull');
        return t(alcohol.dayShare > 0 ? 'treeHalf' : 'treeNone');
    };
    const forTree = treeText();

    return (
        <View style={styles.content}>
            <View style={styles.today}>
                <View style={styles.texts}>
                    <Text style={styles.label} testID="alcohol-today">{state === 'missed' ? drinksText(alcohol.today.drinks) : t('nothing')}</Text>
                    {status ? <Text style={[styles.status, state === 'done' ? styles.done : null]} testID="alcohol-status">{status}</Text> : null}
                </View>
                {state === 'missed' ? (
                    <IconButton onPress={alcohol.undo} accessibilityLabel={t('undo')} haptic testID="alcohol-undo">
                        <MinusIcon color={colors.textSecondary} size={20} />
                    </IconButton>
                ) : (
                    // What a passive card ticked off is taken back by logging a drink.
                    <CheckCircle
                        checked={state !== 'open'}
                        onToggle={state === 'assumed' ? undefined : alcohol.toggleNone}
                        label={t('nothing')}
                        size="large"
                        isAssumed={state === 'assumed'}
                        testID="alcohol-none"
                    />
                )}
            </View>
            <DrinkButtons onAdd={alcohol.add} />
            <View style={styles.week}>
                <View style={styles.sum}>
                    <Text style={styles.count} testID="alcohol-count">{count}</Text>
                    <Text style={styles.unit}>{t('inWeek', { count })}</Text>
                    <Text style={[styles.unit, styles.grams]} testID="alcohol-grams">{t('grams', { grams })}</Text>
                </View>
                <View style={styles.days}>
                    {week.map(({ date, count: ofDay }, index) => {
                        const weekday = WEEKDAY_KEYS[fromLocalISODate(date).getDay()] ?? 'mon';
                        return (
                            <View key={date} style={styles.day} accessible accessibilityLabel={t('day', { day: t(`common:weekdayLong_${weekday}`), count: ofDay })}>
                                <View style={styles.dots}>
                                    {ofDay === 0 ? <View style={styles.noDot} /> : null}
                                    {ofDay > MAX_DOTS ? <Text style={styles.many}>{ofDay}</Text> : Array.from({ length: ofDay }, (_unused, dot) => <View key={dot} style={styles.dot} />)}
                                </View>
                                <Text style={[styles.weekday, index === week.length - 1 ? styles.done : null]}>{t(`common:weekday_${weekday}`)}</Text>
                            </View>
                        );
                    })}
                </View>
                <Text style={[styles.note, isRisky ? styles.risky : null]} testID="alcohol-risk">{t(risk)}</Text>
                {forTree ? <Text style={styles.note} testID="alcohol-tree">{forTree}</Text> : null}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: {
        gap: 14,
    },
    today: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 48,
        gap: 10,
    },
    texts: {
        flex: 1,
    },
    label: {
        ...TEXT.listItem,
        color: colors.text,
    },
    status: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    done: {
        color: colors.primaryText,
    },
    week: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
        paddingTop: 12,
        gap: 10,
    },
    sum: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 8,
    },
    count: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 32,
        lineHeight: 37,
        color: colors.text,
    },
    unit: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    grams: {
        marginLeft: 'auto',
    },
    days: {
        flexDirection: 'row',
    },
    day: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
    },
    dots: {
        height: MAX_DOTS * DOT + 4,
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: 2,
    },
    dot: {
        width: DOT,
        height: DOT,
        borderRadius: DOT / 2,
        backgroundColor: colors.textSecondary,
    },
    noDot: {
        width: DOT,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.track,
    },
    many: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 17,
        color: colors.text,
    },
    weekday: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    note: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    risky: {
        color: colors.warningText,
    },
});

export default AlcoholDay;
