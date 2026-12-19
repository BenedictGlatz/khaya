import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import { formatDayMonthYear, parseBirthday, toLocalISODate } from '@core/utils/dates';
import { BIRTHDAY_PICKER_START_AGE, BIRTHDAY_YEARS_SPAN } from '@core/constants';
import DatePickerModal from '@shared/DatePickerModal';
import { birthdayYears } from '@shared/DatePickerModal/datePickerParts';
import strings from './BirthdayField.i18n';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { FIELD_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';

/** Props of {@link BirthdayField}. */
export interface BirthdayFieldProps {
    /** Label above the field, already translated. */
    label: string;
    /** The birthday as stored: 'YYYY-MM-DD', 'DD.MM.YYYY' from older versions, or empty. */
    value: string;
    /** Called with the picked birthday as 'YYYY-MM-DD'. */
    onChange: (isoDate: string) => void;
}

/**
 * The profile's birthday: shows the date and opens the day / month / year
 * picker on a tap, so it cannot be typed in a format the app does not read.
 * Looks like an input field.
 * @param props - Component props, see {@link BirthdayFieldProps}
 * @returns The field
 */
const BirthdayField = ({ label, value, onChange }: BirthdayFieldProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const [isPicking, setIsPicking] = useState(false);

    const birthday = parseBirthday(value);
    const today = new Date();
    // Without a birthday the picker opens some years back, where a birthday is likelier than today.
    const pickerStart = birthday
        ?? new Date(today.getFullYear() - BIRTHDAY_PICKER_START_AGE, today.getMonth(), today.getDate());

    return (
        <View style={styles.container}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
            <TouchableOpacity
                testID="profile-birthday"
                style={[styles.field, { backgroundColor: colors.surface, borderColor: colors.edge }]}
                onPress={() => setIsPicking(true)}
                accessibilityRole="button"
                accessibilityLabel={label}
            >
                <Text style={[styles.value, { color: birthday ? colors.text : colors.textMuted }]}>
                    {birthday ? formatDayMonthYear(birthday) : t('placeholder')}
                </Text>
            </TouchableOpacity>

            <DatePickerModal
                visible={isPicking}
                title={label}
                selectedDate={pickerStart}
                years={birthdayYears(today, BIRTHDAY_YEARS_SPAN)}
                onConfirm={date => onChange(toLocalISODate(date))}
                onClose={() => setIsPicking(false)}
            />
        </View>
    );
};

// Matches the look of the shared InputField next to it.
const styles = StyleSheet.create({
    container: {
        marginBottom: 16,
    },
    label: {
        ...TEXT.label,
        marginBottom: 6,
        marginLeft: 4,
    },
    field: {
        borderRadius: FIELD_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        paddingHorizontal: 16,
        paddingVertical: 13,
    },
    value: {
        fontFamily: FONT_FAMILY.body700,
        fontSize: 16,
    },
});

export default BirthdayField;
