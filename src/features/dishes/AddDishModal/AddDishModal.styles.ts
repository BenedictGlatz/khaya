// Styles for AddDishModal. The ingredient picker and the totals card carry their own.
import { StyleSheet } from 'react-native';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import { LIST_ITEM_GAP, PAGE_PADDING } from '@theme/surfaces';

export const styles = StyleSheet.create({
    keyboardAvoider: {
        flex: 1,
    },
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        paddingHorizontal: PAGE_PADDING,
    },
    section: {
        marginTop: 12,
    },
    // Room between a section's heading and its first row.
    sectionGap: {
        height: 12,
    },
    ingredientRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: LIST_ITEM_GAP,
    },
    ingredientInfo: {
        flex: 1,
        flexShrink: 1,
    },
    ingredientName: {
        ...TEXT.link,
    },
    ingredientMacros: {
        ...TEXT.axis,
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
        fontFamily: FONT_FAMILY.body600,
        fontSize: 14,
        marginLeft: 8,
    },
    gramsField: {
        marginBottom: 0,
    },
    removeButton: {
        padding: 8,
    },
    emptyText: {
        ...TEXT.secondary,
        textAlign: 'center',
        paddingVertical: 20,
    },
    footer: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 12,
        paddingBottom: 32,
    },
});
