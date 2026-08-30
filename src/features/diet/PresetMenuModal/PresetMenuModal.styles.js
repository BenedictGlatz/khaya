// Styles for PresetMenuModal.
// Split out to keep the component file under the 400-line limit.
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    modalContainer: {
        width: '100%',
        maxWidth: 420,
        borderRadius: 20,
        padding: 20,
        paddingTop: 44,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    closeBtn: {
        position: 'absolute',
        top: 14,
        right: 14,
        zIndex: 10,
        padding: 4,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 16,
    },
    subtitle: {
        fontSize: 14,
        marginBottom: 16,
        lineHeight: 20,
    },
    pageHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    backButton: {
        padding: 4,
    },

    // Menu items
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 14,
        marginBottom: 10,
        gap: 14,
    },
    menuIconWrap: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuTextWrap: { flex: 1 },
    menuItemTitle: { fontSize: 15, fontWeight: '600' },
    menuItemSub: { fontSize: 12, marginTop: 2 },

    // Input
    input: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        marginBottom: 16,
    },

    // Primary button
    primaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
        borderRadius: 12,
        gap: 8,
    },
    primaryButtonText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#0F0F0F',
    },

    // Preset cards
    presetCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 12,
        marginBottom: 8,
    },
    presetInfo: { flex: 1 },
    presetName: { fontSize: 15, fontWeight: '600' },
    presetMeta: { fontSize: 12, marginTop: 2 },
    deleteBtn: { padding: 8 },

    // Empty state
    emptyState: {
        paddingVertical: 40,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 22,
    },

    // Create preset
    dayTabsRow: {
        marginBottom: 12,
        flexGrow: 0,
    },
    dayTab: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1.5,
        marginRight: 6,
        alignItems: 'center',
    },
    dayTabText: { fontSize: 13, fontWeight: '600' },
    dayDot: {
        width: 5,
        height: 5,
        borderRadius: 3,
        marginTop: 3,
    },
    createSlot: {
        marginBottom: 14,
    },
    slotHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    slotLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
    slotAddBtn: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    slotAddText: { fontSize: 12, fontWeight: '600' },
    createDishItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderRadius: 10,
        marginBottom: 4,
        gap: 8,
    },
    createDishName: { flex: 1, fontSize: 14, fontWeight: '500' },
    emptySlot: { fontSize: 12, fontStyle: 'italic', paddingVertical: 6 },

    // Inline dish picker
    dishPickerInline: {
        borderWidth: 1,
        borderRadius: 12,
        marginTop: 6,
        maxHeight: 180,
        overflow: 'hidden',
    },
    dishPickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderBottomWidth: 1,
    },
    dishPickerName: { fontSize: 14, fontWeight: '500' },
    dishPickerMeta: { fontSize: 12 },

    // Add snack button
    addSnackBtn: {
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderRadius: 12,
        paddingVertical: 10,
        alignItems: 'center',
        marginTop: 4,
        marginBottom: 8,
    },
    addSnackText: { fontSize: 13, fontWeight: '600' },

    // Confirmation overlay
    confirmOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        zIndex: 100,
    },
    confirmBox: {
        width: '100%',
        maxWidth: 320,
        borderRadius: 16,
        padding: 24,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    confirmTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
    confirmMessage: { fontSize: 14, lineHeight: 20, marginBottom: 20 },
    confirmButtons: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
    },
    confirmBtn: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 10,
        minWidth: 80,
        alignItems: 'center',
    },
    confirmBtnText: { fontSize: 14, fontWeight: '600', color: '#0F0F0F' },
});
