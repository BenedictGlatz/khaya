/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { ISODate, WeightSource } from '@core/storage/types';
import { formatDayMonthYear, fromLocalISODate, WEEKDAY_KEYS } from '@core/utils/dates';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import { CalendarIcon, TrashIcon } from '@shared/icons';
import WeightField from '@features/dashboard/WeightField';
import { HandIcon, HeartIcon } from '@features/dashboard/DashboardIcons';
import weighInStrings from '@features/dashboard/WeighInRow/WeighInRow.i18n';
import { TEXT } from '@theme/typography';
import { FIELD_RADIUS, PAGE_PADDING, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import strings from './WeighInSheet.i18n';

/** Props of {@link WeighInSheet}. */
export interface WeighInSheetProps {
    visible: boolean;
    /** The day the weigh-in is for; the date button opens a picker for another. */
    date: ISODate;
    /** The weight as typed. */
    weightText: string;
    onChangeWeight: (text: string) => void;
    /** Where the weigh-in came from, named beside the title. */
    source: WeightSource;
    /** Shown under the field when the typed weight is not one. */
    invalidWeight: boolean;
    onPickDate: () => void;
    onDelete: () => void;
    onSave: () => void;
    onClose: () => void;
}

/**
 * The sheet to correct one weigh-in (#259): its day, which opens the date
 * picker, its weight between − and +, and Delete and Save. The draft lives in
 * the page, so it survives the date picker, which opens in its place.
 * @param props - Component props, see {@link WeighInSheetProps}
 * @returns The sheet
 */
const WeighInSheet = ({
    visible, date, weightText, onChangeWeight, source, invalidWeight, onPickDate, onDelete, onSave, onClose,
}: WeighInSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: tSource } = useTranslations(weighInStrings);
    const day = fromLocalISODate(date);
    const weekday = WEEKDAY_KEYS[day.getDay()] ?? 'mon';

    return (
        <BottomSheet visible={visible} onClose={onClose} avoidKeyboard testID="weigh-in-sheet">
            <View style={styles.content}>
                <View style={styles.titleRow}>
                    <Text style={styles.title}>{t('title')}</Text>
                    <View style={styles.sourceRow}>
                        {source === 'health' ? <HeartIcon color={colors.error} /> : <HandIcon color={colors.textSecondary} />}
                        <Text style={styles.source}>{tSource(source)}</Text>
                    </View>
                </View>

                <Text style={styles.label}>{t('date')}</Text>
                <TouchableOpacity
                    style={styles.dateField}
                    onPress={onPickDate}
                    accessibilityRole="button"
                    accessibilityLabel={t('date')}
                    testID="weigh-in-date"
                >
                    <Text style={styles.dateText}>{`${t(`common:weekdayLong_${weekday}`)}, ${formatDayMonthYear(day)}`}</Text>
                    <CalendarIcon color={colors.text} size={20} />
                </TouchableOpacity>

                <Text style={styles.label}>{t('weight')}</Text>
                <WeightField value={weightText} onChangeText={onChangeWeight} />
                {invalidWeight ? <Text style={styles.problem} accessibilityRole="alert">{t('invalidWeight')}</Text> : null}

                <View style={styles.buttons}>
                    <Button
                        variant="secondary"
                        title={t('common:delete')}
                        icon={<TrashIcon color={colors.error} size={18} />}
                        textStyle={styles.deleteText}
                        onPress={onDelete}
                        style={styles.deleteButton}
                        testID="weigh-in-sheet-delete"
                    />
                    <Button title={t('common:save')} onPress={onSave} style={styles.saveButton} testID="weigh-in-sheet-save" />
                </View>
            </View>
        </BottomSheet>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 14,
    },
    title: {
        ...TEXT.section,
        color: colors.text,
        flexShrink: 1,
    },
    sourceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    source: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    label: {
        ...TEXT.label,
        color: colors.textSecondary,
        marginTop: 12,
        marginBottom: 8,
    },
    dateField: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 18,
        paddingVertical: 16,
        borderRadius: FIELD_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
    },
    dateText: {
        ...TEXT.listItem,
        color: colors.text,
    },
    problem: {
        ...TEXT.label,
        color: colors.error,
        textAlign: 'center',
        marginTop: 10,
    },
    buttons: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 22,
    },
    deleteButton: {
        flex: 2,
    },
    deleteText: {
        color: colors.error,
    },
    saveButton: {
        flex: 3,
    },
});

export default WeighInSheet;
