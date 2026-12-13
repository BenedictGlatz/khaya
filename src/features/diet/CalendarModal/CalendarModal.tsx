/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate } from '@core/utils/dates';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import MonthCalendar from '@features/diet/MonthCalendar';

/** Props of {@link CalendarModal}. */
export interface CalendarModalProps {
    visible: boolean;
    /** The weekday the grid starts on, 0 = Sunday. */
    weekStartDay: number;
    /** The selected date, which also picks the month the calendar opens on. */
    selectedDate: ISODate;
    todayDate: ISODate;
    /** Called with the tapped date; the dialog closes itself. */
    onSelectDate: (date: ISODate) => void;
    onClose: () => void;
}

/**
 * The month calendar in a dialog, for jumping to any day of the planner.
 * @param props - Component props, see {@link CalendarModalProps}
 * @returns The rendered dialog
 */
const CalendarModal = ({ visible, weekStartDay, selectedDate, todayDate, onSelectDate, onClose }: CalendarModalProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(common);
    const styles = createStyles(colors);
    const selected = fromLocalISODate(selectedDate);

    const handleSelect = (date: ISODate): void => {
        onSelectDate(date);
        onClose();
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
                <View style={styles.content} onStartShouldSetResponder={() => true}>
                    {/* Mounted only while open, so it opens on the selected month every time. */}
                    {visible ? (
                        <MonthCalendar
                            initialMonth={selected.getMonth()}
                            initialYear={selected.getFullYear()}
                            weekStartDay={weekStartDay}
                            selectedDate={selectedDate}
                            todayDate={todayDate}
                            onSelectDate={handleSelect}
                        />
                    ) : null}
                    <TouchableOpacity style={styles.closeButton} onPress={onClose} accessibilityRole="button">
                        <Text style={styles.closeText}>{t('common:close')}</Text>
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        </Modal>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.overlay,
    },
    content: {
        width: '90%',
        maxWidth: 400,
        borderRadius: 16,
        padding: 16,
        backgroundColor: colors.surface,
    },
    closeButton: {
        marginTop: 12,
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
        backgroundColor: colors.primary,
    },
    closeText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.onPrimary,
    },
});

export default CalendarModal;
