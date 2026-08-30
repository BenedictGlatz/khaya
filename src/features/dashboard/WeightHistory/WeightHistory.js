import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Line, Text as SvgText } from 'react-native-svg';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@theme/ThemeContext';
import { loadWeightHistory, saveWeightEntry, getLatestWeight } from '@core/storage';
import WeightInputModal from '@features/dashboard/WeightInputModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - 48;
const CHART_HEIGHT = 180;
const PADDING_LEFT = 48;
const PADDING_RIGHT = 10;
const PADDING_TOP = 10;
const PADDING_BOTTOM = 38;

// Process weight history into chart data
const processWeightData = (weightHistory, viewMode, t) => {
    const entries = Object.entries(weightHistory)
        .map(([date, data]) => ({
            date,
            weight: data.weight,
        }))
        .sort((a, b) => new Date(a.date) - new Date(b.date));

    if (entries.length === 0) return [];

    if (viewMode === 'month') {
        // Last 31 days
        const now = new Date();
        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const monthData = entries.filter(e => new Date(e.date) >= thirtyDaysAgo);
        return monthData.map((entry, index) => {
            const d = new Date(entry.date);
            const dayNum = d.getDate().toString().padStart(2, '0');
            return {
                day: index + 1,
                weight: entry.weight,
                date: entry.date,
                label: `${dayNum}.`,
            };
        });
    } else {
        // Year view - group by month
        const monthlyData = {};
        entries.forEach(entry => {
            const month = entry.date.substring(0, 7); // 'YYYY-MM'
            if (!monthlyData[month] || new Date(entry.date) > new Date(monthlyData[month].date)) {
                monthlyData[month] = entry;
            }
        });

        const monthKeys = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
        return Object.entries(monthlyData)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-12)
            .map(([month, data], index) => ({
                day: index + 1,
                weight: data.weight,
                label: t(`components.weightHistory.months.${monthKeys[parseInt(month.split('-')[1]) - 1]}`),
                date: data.date,
            }));
    }
};

const WeightChart = ({ data, isYearView = false, colors }) => {
    const { t } = useTranslation();
    if (!data || data.length === 0) {
        return (
            <View style={styles.emptyChart}>
                <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>
                    {t('components.weightHistory.noData')}
                </Text>
            </View>
        );
    }

    if (data.length === 1) {
        return (
            <View style={styles.singlePointChart}>
                <Text style={{ color: colors.text, fontSize: 24, fontWeight: 'bold' }}>
                    {t('components.weightHistory.weightKg', { weight: data[0].weight })}
                </Text>
                <Text style={{ color: colors.textSecondary, marginTop: 8 }}>
                    {t('components.weightHistory.singleEntry', { date: new Date(data[0].date).toLocaleDateString('en-GB') })}
                </Text>
            </View>
        );
    }

    const weights = data.map(d => d.weight);
    const minWeight = Math.floor(Math.min(...weights) - 1);
    const maxWeight = Math.ceil(Math.max(...weights) + 1);
    const weightRange = maxWeight - minWeight || 1;

    const chartWidth = CHART_WIDTH - PADDING_LEFT - PADDING_RIGHT;
    const chartHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;

    const getX = (index) => PADDING_LEFT + (index / (data.length - 1)) * chartWidth;
    const getY = (weight) => PADDING_TOP + chartHeight - ((weight - minWeight) / weightRange) * chartHeight;

    let pathD = '';
    let areaPathD = '';

    data.forEach((point, i) => {
        const x = getX(i);
        const y = getY(point.weight);

        if (i === 0) {
            pathD = `M ${x} ${y}`;
            areaPathD = `M ${x} ${CHART_HEIGHT - PADDING_BOTTOM} L ${x} ${y}`;
        } else {
            pathD += ` L ${x} ${y}`;
            areaPathD += ` L ${x} ${y}`;
        }
    });

    areaPathD += ` L ${getX(data.length - 1)} ${CHART_HEIGHT - PADDING_BOTTOM} Z`;

    const yAxisLabels = [];
    const numLabels = 5;
    for (let i = 0; i <= numLabels; i++) {
        const weight = minWeight + (weightRange / numLabels) * i;
        yAxisLabels.push({
            value: weight.toFixed(1),
            y: getY(weight),
        });
    }

    const xAxisLabels = [];
    if (isYearView) {
        data.forEach((point, i) => {
            if (i % 2 === 0 || data.length <= 6) {
                xAxisLabels.push({
                    label: point.label,
                    x: getX(i),
                });
            }
        });
    } else {
        const step = Math.ceil(data.length / 8);
        for (let i = 0; i < data.length; i += step) {
            xAxisLabels.push({
                label: data[i].label,
                x: getX(i),
            });
        }
    }

    return (
        <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
            <Defs>
                <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#A855F7" stopOpacity="0.6" />
                    <Stop offset="0.5" stopColor="#3B82F6" stopOpacity="0.3" />
                    <Stop offset="1" stopColor="#22D3EE" stopOpacity="0.1" />
                </LinearGradient>
            </Defs>

            {/* Grid lines */}
            {yAxisLabels.map((label, i) => (
                <Line
                    key={i}
                    x1={PADDING_LEFT}
                    y1={label.y}
                    x2={CHART_WIDTH - PADDING_RIGHT}
                    y2={label.y}
                    stroke={colors.surfaceLight}
                    strokeWidth="1"
                    strokeDasharray="4,4"
                />
            ))}

            {/* Area fill */}
            <Path d={areaPathD} fill="url(#areaGradient)" />

            {/* Line */}
            <Path
                d={pathD}
                stroke="#A855F7"
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
            />

            {/* Y-axis title "kg" - rotated */}
            <SvgText
                x={8}
                y={(PADDING_TOP + CHART_HEIGHT - PADDING_BOTTOM) / 2}
                fontSize="11"
                fill={colors.textSecondary}
                textAnchor="middle"
                fontFamily="-apple-system, 'Helvetica Neue', sans-serif"
                transform={`rotate(-90, 8, ${(PADDING_TOP + CHART_HEIGHT - PADDING_BOTTOM) / 2})`}
            >
                kg
            </SvgText>

            {/* Y-axis tick labels */}
            {yAxisLabels.map((label, i) => (
                <SvgText
                    key={i}
                    x={PADDING_LEFT - 5}
                    y={label.y + 4}
                    fontSize="11"
                    fill={colors.textSecondary}
                    textAnchor="end"
                    fontFamily="-apple-system, 'Helvetica Neue', sans-serif"
                >
                    {label.value}
                </SvgText>
            ))}

            {/* X-axis tick labels */}
            {xAxisLabels.map((label, i) => (
                <SvgText
                    key={i}
                    x={label.x}
                    y={CHART_HEIGHT - 20}
                    fontSize="11"
                    fill={colors.textSecondary}
                    textAnchor="middle"
                    fontFamily="-apple-system, 'Helvetica Neue', sans-serif"
                >
                    {label.label}
                </SvgText>
            ))}

            {/* X-axis title */}
            <SvgText
                x={PADDING_LEFT + (CHART_WIDTH - PADDING_LEFT - PADDING_RIGHT) / 2}
                y={CHART_HEIGHT - 4}
                fontSize="11"
                fill={colors.textSecondary}
                textAnchor="middle"
                fontFamily="-apple-system, 'Helvetica Neue', sans-serif"
            >
                {isYearView ? t('components.weightHistory.chartMonth') : t('components.weightHistory.chartDay')}
            </SvgText>
        </Svg>
    );
};

/**
 * Weight history chart with month/year view toggle and weight entry modal.
 * @param {object} props - Component props
 * @param {number} [props.initialWeight] - Initial weight value for the modal input
 * @returns {React.ReactElement} Rendered weight history component
 */
const WeightHistory = ({ initialWeight = 0 }) => {
    const { colors } = useTheme();
    const { t } = useTranslation();
    const [viewMode, setViewMode] = useState('month');
    const [showModal, setShowModal] = useState(false);
    const [weightHistory, setWeightHistory] = useState({});
    const [currentWeight, setCurrentWeight] = useState(initialWeight);
    const [weightChange, setWeightChange] = useState(0);

    const loadData = async () => {
        const history = await loadWeightHistory();
        setWeightHistory(history);

        const latest = await getLatestWeight();
        if (latest) {
            setCurrentWeight(latest.weight);

            // Calculate weight change (compare to previous entry)
            const dates = Object.keys(history).sort().reverse();
            if (dates.length >= 2) {
                const previousWeight = history[dates[1]].weight;
                setWeightChange(parseFloat((latest.weight - previousWeight).toFixed(1)));
            }
        } else if (initialWeight > 0) {
            setCurrentWeight(initialWeight);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [initialWeight]),
    );

    const handleSaveWeight = async (date, weight) => {
        const success = await saveWeightEntry(date, weight);
        if (success) {
            await loadData(); // Reload data after saving
        }
    };

    const data = processWeightData(weightHistory, viewMode, t);

    return (
        <View style={styles.container}>
            {/* Weight Card - Now Clickable */}
            <TouchableOpacity
                style={[styles.weightCard, { backgroundColor: colors.surface }]}
                onPress={() => setShowModal(true)}
                activeOpacity={0.7}
            >
                <View style={styles.weightInfo}>
                    <Text style={[styles.weightLabel, { color: colors.textSecondary }]}>{t('components.weightHistory.currentWeight')}</Text>
                    <View style={styles.weightRow}>
                        <Text style={[styles.weightValue, { color: colors.text }]}>
                            {currentWeight > 0 ? t('components.weightHistory.weightKg', { weight: currentWeight }) : t('components.weightHistory.noWeight')}
                        </Text>
                        {weightChange !== 0 && (
                            <View style={styles.trendContainer}>
                                <Text style={[styles.trendIcon, { color: weightChange < 0 ? colors.success : colors.error }]}>
                                    {weightChange < 0 ? '↘' : '↗'}
                                </Text>
                                <Text style={[
                                    styles.trendValue,
                                    { color: weightChange < 0 ? colors.success : colors.error },
                                ]}>
                                    {weightChange > 0 ? '+' : ''}{weightChange}
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
                <Text style={[styles.chevron, { color: colors.textSecondary }]}>›</Text>
            </TouchableOpacity>

            {/* Toggle */}
            <View style={styles.toggleContainer}>
                <View style={[styles.toggle, { backgroundColor: colors.surface }]}>
                    <View
                        style={[
                            styles.toggleIndicator,
                            { backgroundColor: colors.surfaceLight },
                            viewMode === 'year' && styles.toggleIndicatorRight,
                        ]}
                    />
                    <TouchableOpacity style={styles.toggleButton} onPress={() => setViewMode('month')}>
                        <Text style={[
                            styles.toggleText,
                            { color: colors.textSecondary },
                            viewMode === 'month' && { color: colors.text, fontWeight: '600' },
                        ]}>
                            {t('components.weightHistory.month')}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.toggleButton} onPress={() => setViewMode('year')}>
                        <Text style={[
                            styles.toggleText,
                            { color: colors.textSecondary },
                            viewMode === 'year' && { color: colors.text, fontWeight: '600' },
                        ]}>
                            {t('components.weightHistory.year')}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Chart */}
            <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
                <WeightChart data={data} isYearView={viewMode === 'year'} colors={colors} />
            </View>

            {/* Weight Input Modal */}
            <WeightInputModal
                visible={showModal}
                onClose={() => setShowModal(false)}
                onSave={handleSaveWeight}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 16,
    },

    // Weight Card
    weightCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
    },
    weightInfo: {},
    weightLabel: {
        fontSize: 13,
        marginBottom: 4,
    },
    weightRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    weightValue: {
        fontSize: 28,
        fontWeight: 'bold',
    },
    trendContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 12,
    },
    trendIcon: {
        fontSize: 16,
    },
    trendValue: {
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 2,
    },
    chevron: {
        fontSize: 28,
    },

    // Toggle
    toggleContainer: {
        alignItems: 'center',
        marginBottom: 16,
    },
    toggle: {
        flexDirection: 'row',
        borderRadius: 20,
        padding: 4,
        position: 'relative',
    },
    toggleIndicator: {
        position: 'absolute',
        top: 4,
        bottom: 4,
        left: 4,
        right: '50%',
        borderRadius: 16,
    },
    toggleIndicatorRight: {
        left: '50%',
        right: 4,
    },
    toggleButton: {
        flex: 1,
        alignItems: 'center',
        zIndex: 1,
    },
    toggleText: {
        paddingVertical: 10,
        paddingHorizontal: 28,
        fontSize: 14,
    },

    // Chart
    chartContainer: {
        borderRadius: 16,
        padding: 12,
        paddingTop: 16,
    },
    emptyChart: {
        height: CHART_HEIGHT,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    singlePointChart: {
        height: CHART_HEIGHT,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default WeightHistory;
