import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';

const PHASES = [
    { id: 'bulk', labelKey: 'components.phaseIndicator.bulk', color: '#3B82F6' },
    { id: 'cut', labelKey: 'components.phaseIndicator.cut', color: '#EC4899' },
    { id: 'maintenance', labelKey: 'components.phaseIndicator.maintenance', color: '#A3E635' },
];

const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Chevron down icon
const ChevronDownIcon = ({ color }) => (
    <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <Path
            d="M6 9L12 15L18 9"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

// Calendar icon
const CalendarIcon = ({ color }) => (
    <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <Path
            d="M19 4H5C3.89543 4 3 4.89543 3 6V20C3 21.1046 3.89543 22 5 22H19C20.1046 22 21 21.1046 21 20V6C21 4.89543 20.1046 4 19 4Z"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <Path d="M16 2V6" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <Path d="M8 2V6" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <Path d="M3 10H21" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

// Simple Date Picker Component
const SimpleDatePicker = ({ visible, onClose, selectedDate, onDateChange, title, colors }) => {
    const { t } = useTranslation();
    const [tempDate, setTempDate] = useState(new Date(selectedDate));

    const years = Array.from({ length: 10 }, (_, i) => 2024 + i);
    const days = Array.from({ length: 31 }, (_, i) => i + 1);

    const handleConfirm = () => {
        onDateChange(tempDate);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={[styles.datePickerOverlay, { backgroundColor: colors.overlay }]}
                activeOpacity={1}
                onPress={onClose}
            >
                <View style={[styles.datePickerContent, { backgroundColor: colors.background }]} onStartShouldSetResponder={() => true}>
                    <Text style={[styles.datePickerTitle, { color: colors.text }]}>{title}</Text>

                    <View style={styles.datePickerSelectors}>
                        {/* Day Selector */}
                        <View style={styles.datePickerColumn}>
                            <Text style={[styles.datePickerLabel, { color: colors.textSecondary }]}>{t('components.phaseIndicator.day')}</Text>
                            <ScrollView style={[styles.datePickerScroll, { backgroundColor: colors.surface }]} showsVerticalScrollIndicator={false}>
                                {days.map((day) => (
                                    <TouchableOpacity
                                        key={day}
                                        style={[
                                            styles.datePickerItem,
                                            tempDate.getDate() === day && { backgroundColor: colors.primary + '30' },
                                        ]}
                                        onPress={() => {
                                            const newDate = new Date(tempDate);
                                            newDate.setDate(day);
                                            setTempDate(newDate);
                                        }}
                                    >
                                        <Text style={[
                                            styles.datePickerItemText,
                                            { color: colors.text },
                                            tempDate.getDate() === day && { color: colors.primary, fontWeight: '600' },
                                        ]}>
                                            {day}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        {/* Month Selector */}
                        <View style={styles.datePickerColumn}>
                            <Text style={[styles.datePickerLabel, { color: colors.textSecondary }]}>{t('components.phaseIndicator.month')}</Text>
                            <ScrollView style={[styles.datePickerScroll, { backgroundColor: colors.surface }]} showsVerticalScrollIndicator={false}>
                                {MONTH_KEYS.map((monthKey, index) => (
                                    <TouchableOpacity
                                        key={monthKey}
                                        style={[
                                            styles.datePickerItem,
                                            tempDate.getMonth() === index && { backgroundColor: colors.primary + '30' },
                                        ]}
                                        onPress={() => {
                                            const newDate = new Date(tempDate);
                                            newDate.setMonth(index);
                                            setTempDate(newDate);
                                        }}
                                    >
                                        <Text style={[
                                            styles.datePickerItemText,
                                            { color: colors.text },
                                            tempDate.getMonth() === index && { color: colors.primary, fontWeight: '600' },
                                        ]}>
                                            {t(`components.phaseIndicator.months.${monthKey}`)}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        {/* Year Selector */}
                        <View style={styles.datePickerColumn}>
                            <Text style={[styles.datePickerLabel, { color: colors.textSecondary }]}>{t('components.phaseIndicator.year')}</Text>
                            <ScrollView style={[styles.datePickerScroll, { backgroundColor: colors.surface }]} showsVerticalScrollIndicator={false}>
                                {years.map((year) => (
                                    <TouchableOpacity
                                        key={year}
                                        style={[
                                            styles.datePickerItem,
                                            tempDate.getFullYear() === year && { backgroundColor: colors.primary + '30' },
                                        ]}
                                        onPress={() => {
                                            const newDate = new Date(tempDate);
                                            newDate.setFullYear(year);
                                            setTempDate(newDate);
                                        }}
                                    >
                                        <Text style={[
                                            styles.datePickerItemText,
                                            { color: colors.text },
                                            tempDate.getFullYear() === year && { color: colors.primary, fontWeight: '600' },
                                        ]}>
                                            {year}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    </View>

                    <View style={styles.datePickerButtons}>
                        <TouchableOpacity style={[styles.datePickerCancelBtn, { backgroundColor: colors.surface }]} onPress={onClose}>
                            <Text style={[styles.datePickerCancelText, { color: colors.textSecondary }]}>{t('common.cancel')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.datePickerConfirmBtn, { backgroundColor: colors.primary }]} onPress={handleConfirm}>
                            <Text style={[styles.datePickerConfirmText, { color: colors.background }]}>{t('common.confirm')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </TouchableOpacity>
        </Modal>
    );
};

/**
 * Visual indicator for the current training phase with date range picker.
 * @param {object} props - Component props
 * @param {string} [props.phase] - Current phase ('bulk', 'cut', or 'maintenance')
 * @param {Date} [props.startDate] - Phase start date
 * @param {Date} [props.endDate] - Phase end date
 * @param {Function} props.onPhaseChange - Callback when phase is changed
 * @param {Function} props.onStartDateChange - Callback when start date is changed
 * @param {Function} props.onEndDateChange - Callback when end date is changed
 * @returns {React.ReactElement} Rendered phase indicator
 */
const PhaseIndicator = ({
    phase = 'bulk',
    startDate = new Date(),
    endDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    onPhaseChange,
    onStartDateChange,
    onEndDateChange,
}) => {
    const { colors } = useTheme();
    const { t } = useTranslation();
    const [showPhasePicker, setShowPhasePicker] = useState(false);
    const [showStartDatePicker, setShowStartDatePicker] = useState(false);
    const [showEndDatePicker, setShowEndDatePicker] = useState(false);

    const currentPhase = PHASES.find(p => p.id === phase) || PHASES[0];

    // Calculate progress
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);
    const totalDuration = end.getTime() - start.getTime();
    const elapsed = now.getTime() - start.getTime();
    const progress = Math.max(0, Math.min(1, elapsed / totalDuration));

    // Format date
    const formatDate = (date) => {
        const d = new Date(date);
        const day = d.getDate().toString().padStart(2, '0');
        const month = (d.getMonth() + 1).toString().padStart(2, '0');
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const handleSelectPhase = (phaseId) => {
        onPhaseChange && onPhaseChange(phaseId);
        setShowPhasePicker(false);
    };

    const handleStartDateChange = (date) => {
        onStartDateChange && onStartDateChange(date);
    };

    const handleEndDateChange = (date) => {
        onEndDateChange && onEndDateChange(date);
    };

    return (
        <View style={styles.container}>
            {/* Phase Selector */}
            <TouchableOpacity
                style={[styles.phaseSelector, { backgroundColor: colors.surface }]}
                onPress={() => setShowPhasePicker(true)}
                activeOpacity={0.8}
            >
                <Text style={[styles.phaseLabel, { color: colors.text }]}>{t(currentPhase.labelKey)}</Text>
                <ChevronDownIcon color={colors.text} />
            </TouchableOpacity>

            {/* Progress Bar */}
            <View style={[styles.progressContainer, { backgroundColor: colors.surface }]}>
                <View style={styles.progressLabels}>
                    <TouchableOpacity onPress={() => setShowStartDatePicker(true)}>
                        <Text style={[styles.dateLabel, { color: colors.textSecondary }]}>{t('components.phaseIndicator.startDate')} <CalendarIcon color={colors.primary} /></Text>
                        <Text style={[styles.dateValue, { color: colors.primary }]}>{formatDate(startDate)}</Text>
                    </TouchableOpacity>
                    <View style={styles.progressBarWrapper}>
                        <Svg width="100%" height="8" style={styles.progressBarSvg}>
                            <Defs>
                                <LinearGradient id="progressGradient" x1="0" y1="0" x2="1" y2="0">
                                    <Stop offset="0" stopColor="#22D3EE" />
                                    <Stop offset="0.5" stopColor="#A855F7" />
                                    <Stop offset="1" stopColor="#EC4899" />
                                </LinearGradient>
                            </Defs>
                            {/* Background */}
                            <Rect x="0" y="0" width="100%" height="8" rx="4" fill={colors.surfaceLight} />
                            {/* Progress */}
                            <Rect
                                x="0"
                                y="0"
                                width={`${progress * 100}%`}
                                height="8"
                                rx="4"
                                fill="url(#progressGradient)"
                            />
                        </Svg>
                        {/* Current position indicator */}
                        <View style={[styles.progressIndicator, { left: `${progress * 100}%`, backgroundColor: colors.text, borderColor: colors.surface }]} />
                    </View>
                    <TouchableOpacity onPress={() => setShowEndDatePicker(true)} style={styles.endDateContainer}>
                        <Text style={[styles.dateLabel, { color: colors.textSecondary }]}>{t('components.phaseIndicator.endDate')} <CalendarIcon color={colors.primary} /></Text>
                        <Text style={[styles.dateValue, { color: colors.primary }]}>{formatDate(endDate)}</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Phase Picker Modal */}
            <Modal
                visible={showPhasePicker}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowPhasePicker(false)}
            >
                <TouchableOpacity
                    style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
                    activeOpacity={1}
                    onPress={() => setShowPhasePicker(false)}
                >
                    <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
                        <Text style={[styles.modalTitle, { color: colors.text }]}>{t('components.phaseIndicator.selectPhase')}</Text>
                        {PHASES.map((p) => (
                            <TouchableOpacity
                                key={p.id}
                                style={[
                                    styles.phaseOption,
                                    { backgroundColor: colors.surface },
                                    phase === p.id && { backgroundColor: colors.primary + '20', borderWidth: 1, borderColor: colors.primary },
                                ]}
                                onPress={() => handleSelectPhase(p.id)}
                            >
                                <View style={[styles.phaseColorDot, { backgroundColor: p.color }]} />
                                <Text style={[
                                    styles.phaseOptionText,
                                    { color: colors.text },
                                    phase === p.id && { fontWeight: '600', color: colors.primary },
                                ]}>
                                    {t(p.labelKey)}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Start Date Picker */}
            <SimpleDatePicker
                visible={showStartDatePicker}
                onClose={() => setShowStartDatePicker(false)}
                selectedDate={startDate}
                onDateChange={handleStartDateChange}
                title={t('components.phaseIndicator.selectStartDate')}
                colors={colors}
            />

            {/* End Date Picker */}
            <SimpleDatePicker
                visible={showEndDatePicker}
                onClose={() => setShowEndDatePicker(false)}
                selectedDate={endDate}
                onDateChange={handleEndDateChange}
                title={t('components.phaseIndicator.selectEndDate')}
                colors={colors}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: 20,
    },

    // Phase Selector
    phaseSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        paddingVertical: 16,
        paddingHorizontal: 24,
        marginBottom: 12,
    },
    phaseLabel: {
        fontSize: 20,
        fontWeight: '600',
        marginRight: 8,
    },

    // Progress Container
    progressContainer: {
        borderRadius: 12,
        padding: 16,
    },
    progressLabels: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    dateLabel: {
        fontSize: 12,
        marginBottom: 2,
    },
    dateValue: {
        fontSize: 12,
        fontWeight: '600',
    },
    endDateContainer: {
        alignItems: 'flex-end',
    },
    progressBarWrapper: {
        flex: 1,
        marginHorizontal: 12,
        height: 20,
        justifyContent: 'center',
        position: 'relative',
    },
    progressBarSvg: {
        position: 'absolute',
        top: 6,
    },
    progressIndicator: {
        position: 'absolute',
        top: 4,
        width: 12,
        height: 12,
        borderRadius: 6,
        marginLeft: -6,
        borderWidth: 2,
    },

    // Modal
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    modalContent: {
        borderRadius: 16,
        padding: 20,
        width: '100%',
        maxWidth: 300,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 16,
        textAlign: 'center',
    },
    phaseOption: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 10,
        marginBottom: 8,
    },
    phaseColorDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 12,
    },
    phaseOptionText: {
        fontSize: 16,
    },

    // Date Picker
    datePickerOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    datePickerContent: {
        borderRadius: 16,
        padding: 20,
        width: '100%',
        maxWidth: 340,
    },
    datePickerTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 20,
        textAlign: 'center',
    },
    datePickerSelectors: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    datePickerColumn: {
        flex: 1,
        marginHorizontal: 4,
    },
    datePickerLabel: {
        fontSize: 12,
        textAlign: 'center',
        marginBottom: 8,
    },
    datePickerScroll: {
        height: 150,
        borderRadius: 8,
    },
    datePickerItem: {
        paddingVertical: 10,
        paddingHorizontal: 8,
        alignItems: 'center',
    },
    datePickerItemText: {
        fontSize: 14,
    },
    datePickerButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    datePickerCancelBtn: {
        flex: 1,
        paddingVertical: 14,
        marginRight: 8,
        borderRadius: 10,
        alignItems: 'center',
    },
    datePickerCancelText: {
        fontSize: 16,
    },
    datePickerConfirmBtn: {
        flex: 1,
        paddingVertical: 14,
        marginLeft: 8,
        borderRadius: 10,
        alignItems: 'center',
    },
    datePickerConfirmText: {
        fontSize: 16,
        fontWeight: '600',
    },
});

export default PhaseIndicator;
