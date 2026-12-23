/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { useTranslations } from '@i18n/useTranslations';
import type { ISODate, WeightSource } from '@core/storage/types';
import BottomSheet from '@shared/BottomSheet';
import Button from '@shared/Button';
import InputField from '@shared/InputField';
import { TrashIcon } from '@shared/icons';
import WeightField from '@features/dashboard/WeightField';
import WeighInDateField from '@features/dashboard/WeighInDateField';
import { HandIcon, HeartIcon } from '@features/dashboard/DashboardIcons';
import weighInStrings from '@features/dashboard/WeighInRow/WeighInRow.i18n';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';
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
    /** The body fat in % as typed (#319); empty for none. */
    bodyFatText: string;
    onChangeBodyFat: (text: string) => void;
    /** Shown under the body fat field when it holds no plausible body fat. */
    invalidBodyFat: boolean;
    /** Opens the calculator for the body fat from tape or caliper measurements. */
    onCalculateBodyFat: () => void;
    onPickDate: () => void;
    onDelete: () => void;
    onSave: () => void;
    onClose: () => void;
}

/**
 * The sheet to correct one weigh-in (#259): its day, which opens the date
 * picker, its weight between − and +, the day's body fat (#319), and Delete and Save. The draft lives in
 * the page, so it survives the date picker, which opens in its place.
 * @param props - Component props, see {@link WeighInSheetProps}
 * @returns The sheet
 */
const WeighInSheet = ({
    visible, date, weightText, onChangeWeight, source, invalidWeight, bodyFatText, onChangeBodyFat, invalidBodyFat,
    onCalculateBodyFat, onPickDate, onDelete, onSave, onClose,
}: WeighInSheetProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: tSource } = useTranslations(weighInStrings);

    return (
        <BottomSheet visible={visible} onClose={onClose} avoidKeyboard testID="weigh-in-sheet">
            <View style={styles.content}>
                <View style={styles.titleRow}>
                    <Text style={styles.title}>{t('title')}</Text>
                    <View style={styles.sourceRow}>
                        {source === 'health' ? <HeartIcon color={colors.errorText} /> : <HandIcon color={colors.textSecondary} />}
                        <Text style={styles.source}>{tSource(source)}</Text>
                    </View>
                </View>

                <Text style={styles.label}>{t('date')}</Text>
                <WeighInDateField date={date} onPress={onPickDate} label={t('date')} testID="weigh-in-date" />

                <Text style={styles.label}>{t('weight')}</Text>
                <WeightField value={weightText} onChangeText={onChangeWeight} />
                {invalidWeight ? <Text style={styles.problem} accessibilityRole="alert">{t('invalidWeight')}</Text> : null}

                <View style={styles.labelRow}>
                    <Text style={[styles.label, styles.labelInRow]}>{t('bodyFat')}</Text>
                    <Text
                        style={styles.link}
                        onPress={onCalculateBodyFat}
                        accessibilityRole="button"
                        testID="weigh-in-calculate-body-fat"
                    >
                        {t('calculate')}
                    </Text>
                </View>
                <InputField
                    value={bodyFatText}
                    onChangeText={onChangeBodyFat}
                    placeholder={t('optional')}
                    keyboardType="decimal-pad"
                    suffix="%"
                    accessibilityLabel={t('bodyFat')}
                    testID="weigh-in-body-fat"
                />
                {invalidBodyFat ? <Text style={styles.problem} accessibilityRole="alert">{t('invalidBodyFat')}</Text> : null}

                <View style={styles.buttons}>
                    <Button
                        variant="secondary"
                        title={t('common:delete')}
                        icon={<TrashIcon color={colors.errorText} size={18} />}
                        textStyle={styles.deleteText}
                        onPress={onDelete}
                        style={styles.deleteButton}
                        testID="weigh-in-sheet-delete"
                    />
                    <Button title={t('common:save')} onPress={onSave} haptic style={styles.saveButton} testID="weigh-in-sheet-save" />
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
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 12,
        marginBottom: 8,
    },
    labelInRow: {
        marginTop: 0,
        marginBottom: 0,
    },
    link: {
        ...TEXT.link,
        color: colors.primaryText,
    },
    problem: {
        ...TEXT.label,
        color: colors.errorText,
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
        color: colors.errorText,
    },
    saveButton: {
        flex: 3,
    },
});

export default WeighInSheet;
