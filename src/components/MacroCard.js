import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import colors from '../theme/colors';

/**
 * Card displaying a single macro nutrient with label, value, and progress bar.
 * @param {object} props - Component props
 * @param {string} props.label - Macro name (e.g. 'Protein')
 * @param {number} props.value - Current macro value in grams
 * @param {string} [props.unit] - Display unit (default: 'g')
 * @param {string} props.color - Accent color for the progress bar
 * @param {number} [props.progress] - Progress ratio (0 to 1)
 * @returns {React.ReactElement} Rendered macro card
 */
const MacroCard = ({ label, value, unit = 'g', color, progress = 0 }) => {
    return (
        <View style={styles.container}>
            <Text style={styles.value}>{value}{unit}</Text>
            <Text style={styles.label}>{label}</Text>
            <View style={styles.progressContainer}>
                <View
                    style={[
                        styles.progressBar,
                        { width: `${Math.min(progress, 100)}%`, backgroundColor: color },
                    ]}
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        flex: 1,
    },
    value: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
    },
    label: {
        fontSize: 12,
        color: colors.textSecondary,
        marginTop: 2,
        marginBottom: 8,
    },
    progressContainer: {
        width: '80%',
        height: 4,
        backgroundColor: colors.surfaceLight,
        borderRadius: 2,
        overflow: 'hidden',
    },
    progressBar: {
        height: '100%',
        borderRadius: 2,
    },
});

export default MacroCard;
