// Styles for CartScreen.
// Split out to keep the component file under the 400-line limit.
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 8,
    },
    headerTitle: { fontSize: 20, fontWeight: '600' },
    headerSubtitle: { fontSize: 13, marginTop: 2 },

    scrollView: { flex: 1 },
    scrollContent: { paddingHorizontal: 16, paddingTop: 8 },

    // Summary bar
    summaryBar: {
        padding: 16,
        borderRadius: 14,
        marginBottom: 16,
    },
    summaryTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    summaryLabel: { fontSize: 12, marginBottom: 2 },
    summaryValue: { fontSize: 18, fontWeight: '700' },
    selectAllButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 14,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        gap: 8,
    },
    selectAllCheckbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },
    selectAllText: {
        fontSize: 14,
        fontWeight: '600',
    },

    // Section group
    sectionGroup: { marginBottom: 20 },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        gap: 10,
    },
    sectionBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 20,
        gap: 6,
    },
    sectionBadgeNum: { fontSize: 13, fontWeight: '800' },
    sectionTitle: { fontSize: 14, fontWeight: '600' },
    sectionLine: { flex: 1, height: 1 },

    // Item card
    itemCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 12,
        marginBottom: 8,
        gap: 12,
    },

    // Checkbox
    checkbox: {
        width: 26,
        height: 26,
        borderRadius: 8,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },

    // Item info
    itemInfo: { flex: 1 },
    itemName: { fontSize: 15, fontWeight: '600' },
    strikethrough: { textDecorationLine: 'line-through' },
    itemDetails: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 2 },
    itemDetailText: { fontSize: 12 },

    // Package info
    packageInfo: { alignItems: 'flex-end', minWidth: 90 },
    packageRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    packageCount: { fontSize: 13, fontWeight: '600' },
    itemPrice: { fontSize: 14, fontWeight: '700', marginTop: 2 },
    inStockLabel: { fontSize: 13, fontWeight: '600' },

    // Empty state
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyTitle: { fontSize: 20, fontWeight: '600', marginTop: 16, marginBottom: 8 },
    emptySubtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20 },

    // Footer
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.06)',
    },
    footerInfo: {},
    footerLabel: { fontSize: 12 },
    footerTotal: { fontSize: 16, fontWeight: '700' },
    confirmButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 12,
        gap: 8,
    },
    confirmButtonText: { fontSize: 15, fontWeight: '700', color: '#0F0F0F' },
});
