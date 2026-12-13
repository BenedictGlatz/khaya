// Styles for AddIngredientModal. The store-section list carries its own.
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    keyboardAvoider: { flex: 1 },
    container: { flex: 1 },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
    },
    title: { fontSize: 20, fontWeight: '600' },
    closeButton: { padding: 8 },
    content: { flex: 1, paddingHorizontal: 20 },
    section: { marginTop: 24 },
    sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
    row: { flexDirection: 'row', gap: 12 },
    halfInput: { flex: 1 },
    thirdInput: { flex: 1 },
    calculatedPrice: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderRadius: 12,
        marginTop: 8,
    },
    calculatedLabel: { fontSize: 14 },
    calculatedValue: { fontSize: 18, fontWeight: '600' },
    footer: { padding: 20, paddingBottom: 32 },
});
