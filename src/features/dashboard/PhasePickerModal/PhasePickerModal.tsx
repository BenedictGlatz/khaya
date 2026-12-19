/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import type { GoalPhase } from '@core/calculations';
import Dialog from '@shared/Dialog';
import { TEXT } from '@theme/typography';
import { LIST_ITEM_GAP, LIST_ITEM_PADDING, LIST_ITEM_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';

// Narrower than a dialog with text: three short names.
const PICKER_MAX_WIDTH = 320;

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
        <Dialog visible={visible} onClose={onClose} title={title} style={styles.dialog}>
            <View style={styles.options}>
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
        </Dialog>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    dialog: {
        maxWidth: PICKER_MAX_WIDTH,
    },
    options: {
        gap: LIST_ITEM_GAP,
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: LIST_ITEM_PADDING,
        borderRadius: LIST_ITEM_RADIUS,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        backgroundColor: colors.surfaceLight,
    },
    optionSelected: {
        backgroundColor: colors.primarySoft,
        borderColor: colors.primary,
    },
    dot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 12,
    },
    optionText: {
        ...TEXT.link,
        color: colors.text,
    },
    optionTextSelected: {
        color: colors.primaryText,
    },
});

export default PhasePickerModal;
