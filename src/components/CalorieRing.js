import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import colors from '../theme/colors';

/**
 * SVG ring chart visualizing daily calorie consumption vs target.
 * @param {object} props - Component props
 * @param {number} [props.current] - Current calories consumed
 * @param {number} [props.target] - Daily calorie target
 * @param {number} [props.size] - Ring diameter in pixels
 * @param {number} [props.strokeWidth] - Ring stroke width in pixels
 * @returns {React.ReactElement} Rendered calorie ring
 */
const CalorieRing = ({
    current = 0,
    target = 2000,
    size = 200,
    strokeWidth = 12,
}) => {
    const { t } = useTranslation();
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const progress = Math.min(current / target, 1);
    const strokeDashoffset = circumference * (1 - progress);

    // Center position
    const center = size / 2;

    return (
        <View style={[styles.container, { width: size, height: size }]}>
            <Svg width={size} height={size}>
                <G rotation="-90" origin={`${center}, ${center}`}>
                    {/* Background circle */}
                    <Circle
                        cx={center}
                        cy={center}
                        r={radius}
                        stroke={colors.surface}
                        strokeWidth={strokeWidth}
                        fill="transparent"
                    />
                    {/* Progress circle */}
                    <Circle
                        cx={center}
                        cy={center}
                        r={radius}
                        stroke={colors.primary}
                        strokeWidth={strokeWidth}
                        fill="transparent"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                    />
                </G>
            </Svg>

            {/* Center text */}
            <View style={styles.centerContent}>
                <Text style={styles.currentValue}>{current.toLocaleString()}</Text>
                <Text style={styles.targetText}>{t('components.calorieRing.ofTarget', { target: target.toLocaleString() })}</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    centerContent: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
    },
    currentValue: {
        fontSize: 36,
        fontWeight: 'bold',
        color: colors.text,
    },
    targetText: {
        fontSize: 14,
        color: colors.textSecondary,
        marginTop: 4,
    },
});

export default CalorieRing;
