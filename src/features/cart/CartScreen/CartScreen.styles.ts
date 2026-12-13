// Styles for CartScreen. The list's parts (summary, sections, rows) carry their own.
import { StyleSheet } from 'react-native';
import { TOP_FADE_HEIGHT } from '@core/constants';

export const styles = StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: { flex: 1, paddingTop: TOP_FADE_HEIGHT },
    header: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 8,
    },
    headerTitle: { fontSize: 20, fontWeight: '600' },
    headerSubtitle: { fontSize: 13, marginTop: 2 },
    // Top right of the centred header.
    shareButton: { position: 'absolute', right: 16, top: 16, padding: 6 },

    scrollView: { flex: 1 },
    scrollContent: { paddingHorizontal: 16, paddingTop: 8 },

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
    confirmButtonText: { fontSize: 15, fontWeight: '700' },
});
