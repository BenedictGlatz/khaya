// Styles for AddDishModal. The ingredient picker and the totals card carry their own.
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    keyboardAvoider: {
        flex: 1,
    },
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
    gramsField: {
        marginBottom: 0,
    },
    removeButton: {
        padding: 8,
    },
    emptyText: {
        textAlign: 'center',
        fontStyle: 'italic',
        paddingVertical: 20,
    },
    footer: {
        padding: 20,
        paddingBottom: 32,
    },
});
