// Styles for DietScreen.
// Split out to keep the component file under the 400-line limit.
import { StyleSheet, Dimensions } from 'react-native';

/** Viewport width, used for the day-scroller page size. */
export const SCREEN_WIDTH = Dimensions.get('window').width;

export const styles = StyleSheet.create({
    // Week Navigation
    weekNavigation: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    weekNavButton: {
        padding: 8,
    },
    monthYearButton: {
        flex: 1,
        alignItems: 'center',
    },
    monthYearText: {
        fontSize: 18,
        fontWeight: '600',
    },
    todayHint: {
        fontSize: 12,
        marginTop: 2,
    },
    calendarButton: {
        padding: 10,
        borderRadius: 10,
    },

    // Calendar Modal
    calendarModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    calendarModalContent: {
        width: '90%',
        maxWidth: 400,
        borderRadius: 16,
        padding: 16,
    },
    calendarCloseButton: {
        marginTop: 12,
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    calendarCloseButtonText: {
        color: '#000',
        fontWeight: '600',
        fontSize: 16,
    },

    // Day Tabs
    dayTabs: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        paddingVertical: 8,
        justifyContent: 'space-between',
    },
    dayTab: {
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderRadius: 12,
        minWidth: (SCREEN_WIDTH - 24) / 7 - 4,
    },
    dayTabSelected: {
        borderWidth: 1,
    },
    dayTabLabel: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 4,
    },
    dayTabDate: {
        fontSize: 20,
        fontWeight: 'bold',
    },

    // Daily Target
    dailyTarget: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderRadius: 12,
    },
    dailyTargetLabel: {
        fontSize: 14,
        fontWeight: '600',
    },
    dailyTargetValue: {
        fontSize: 16,
    },
    dailyTargetCurrent: {
        fontWeight: 'bold',
    },
    dailyTargetSeparator: {},

    // Meals
    mealsScrollView: {
        flex: 1,
    },
    mealsContent: {
        paddingHorizontal: 20,
        paddingTop: 16,
    },
    mealSection: {
        marginBottom: 16,
    },
    mealSectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    mealSectionLabel: {
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 1,
    },
    addMealIconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptySlotText: {
        fontSize: 13,
        fontStyle: 'italic',
        paddingVertical: 8,
    },
    mealCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        padding: 12,
    },
    mealCheckbox: {
        width: 24,
        height: 24,
        borderRadius: 7,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    portionBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        minWidth: 34,
        alignItems: 'center',
    },
    portionText: {
        fontSize: 12,
        fontWeight: '600',
    },
    mealCardContent: {
        flex: 1,
        marginLeft: 12,
    },
    mealCardName: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    mealCardDetails: {
        fontSize: 13,
    },
    deleteButton: {
        padding: 8,
        marginLeft: 8,
    },
    mealCardEmpty: {
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderStyle: 'dashed',
    },
    mealCardEmptyText: {
        fontSize: 14,
    },

    // Food Icon
    foodIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // FAB
    fab: {
        position: 'absolute',
        right: 20,
        bottom: 140,
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },

    // Modal styles
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '80%',
        paddingBottom: 40,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    emptyPicker: {
        padding: 40,
        alignItems: 'center',
    },
    emptyPickerText: {
        textAlign: 'center',
        fontStyle: 'italic',
        lineHeight: 22,
    },
    dishPickerItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: 1,
    },
    dishPickerInfo: {
        flex: 1,
        marginLeft: 12,
    },
    dishPickerName: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 4,
    },
    dishPickerMacros: {
        fontSize: 13,
    },
});
