/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { GoalPhase } from '@core/calculations';

// Alpha suffix for the tinted background of the current phase.
const SELECTED_TINT_ALPHA = '20';

/** One phase the picker offers. */
export interface PhaseOption {
    id: GoalPhase;
    label: string;
    /** The dot shown next to the name. */
    color: string;
}

/** Props of {@link PhasePickerModal}. */
export interface PhasePickerModalProps {
    visible: boolean;
    title: string;
    options: PhaseOption[];
    selected: GoalPhase;
    onSelect: (phase: GoalPhase) => void;
    onClose: () => void;
}

/**
 * A dialog listing the goal phases, the current one highlighted.
 * @param props - Component props, see {@link PhasePickerModalProps}
 * @returns The rendered dialog
 */
const PhasePickerModal = ({ visible, title, options, selected, onSelect, onClose }: PhasePickerModalProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
                <View style={styles.content}>
                    <Text style={styles.title}>{title}</Text>
                    {options.map(option => {
                        const isSelected = option.id === selected;
                        return (
                            <TouchableOpacity
                                key={option.id}
                                style={[styles.option, isSelected ? styles.optionSelected : null]}
                                onPress={() => onSelect(option.id)}
                                testID={`phase-option-${option.id}`}
                                accessibilityRole="button"
                                accessibilityState={{ selected: isSelected }}
                            >
                                <View style={[styles.dot, { backgroundColor: option.color }]} />
                                <Text style={[styles.optionText, isSelected ? styles.optionTextSelected : null]}>{option.label}</Text>
                            </TouchableOpacity>
                        );
                    })}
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
        padding: 40,
        backgroundColor: colors.overlay,
    },
    content: {
        borderRadius: 16,
        padding: 20,
        width: '100%',
        maxWidth: 300,
        backgroundColor: colors.background,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 16,
        textAlign: 'center',
        color: colors.text,
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 10,
        marginBottom: 8,
        backgroundColor: colors.surface,
    },
    optionSelected: {
        backgroundColor: colors.primary + SELECTED_TINT_ALPHA,
        borderWidth: 1,
        borderColor: colors.primary,
    },
    dot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 12,
    },
    optionText: {
        fontSize: 16,
        color: colors.text,
    },
    optionTextSelected: {
        fontWeight: '600',
        color: colors.primaryText,
    },
});

export default PhasePickerModal;
