// Styles for WeightHistory.
// Split out to keep the component file under the 400-line limit.
import { StyleSheet } from 'react-native';

/** Height of the weight chart in points; the styles and the SVG share it. */
export const CHART_HEIGHT = 180;

export const styles = StyleSheet.create({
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
