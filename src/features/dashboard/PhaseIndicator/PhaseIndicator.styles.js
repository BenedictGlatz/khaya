// Styles for PhaseIndicator.
// Split out to keep the component file under the 400-line limit.
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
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
