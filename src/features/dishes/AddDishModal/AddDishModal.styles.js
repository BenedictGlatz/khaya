// Styles for AddDishModal.
// Split out to keep the component file under the 400-line limit.
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    title: {
        fontSize: 20,
        fontWeight: '600',
    },
    closeButton: {
        padding: 8,
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
    },
    section: {
        marginTop: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        gap: 4,
    },
    addButtonText: {
        color: '#0F0F0F',
        fontWeight: '600',
        fontSize: 14,
    },
    ingredientRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 8,
        marginBottom: 8,
    },
    ingredientInfo: {
        flex: 1,
        flexShrink: 1,
    },
    ingredientName: {
        fontSize: 14,
        fontWeight: '500',
    },
    ingredientMacros: {
        fontSize: 12,
        marginTop: 2,
    },
    gramsInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 8,
        flexShrink: 0,
    },
    gramsInput: {
        width: 80,
    },
    gramLabel: {
        fontSize: 14,
        fontWeight: '500',
        marginLeft: 8,
    },
    removeButton: {
        padding: 8,
    },
    emptyText: {
        textAlign: 'center',
        fontStyle: 'italic',
        paddingVertical: 20,
    },
    totalsCard: {
        padding: 16,
        borderRadius: 12,
        marginTop: 24,
        marginBottom: 16,
    },
    totalsTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 12,
    },
    totalsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 12,
    },
    totalItem: {
        alignItems: 'center',
    },
    totalValue: {
        fontSize: 18,
        fontWeight: '600',
    },
    totalLabel: {
        fontSize: 12,
        marginTop: 2,
    },
    priceTotal: {
        textAlign: 'center',
        fontSize: 14,
        fontWeight: '600',
    },
    footer: {
        padding: 20,
        paddingBottom: 32,
    },
    pickerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'flex-end',
        zIndex: 100,
    },
    pickerBackdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    pickerContainer: {
        maxHeight: '70%',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: 32,
    },
    pickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    pickerTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    pickerList: {
        padding: 16,
    },
    pickerItem: {
        padding: 16,
        borderRadius: 8,
        marginBottom: 8,
    },
    pickerItemText: {
        fontSize: 16,
        fontWeight: '500',
    },
    pickerItemDetail: {
        fontSize: 13,
        marginTop: 2,
    },
    emptyPickerText: {
        textAlign: 'center',
        padding: 32,
        fontStyle: 'italic',
    },
});
