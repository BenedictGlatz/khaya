// Styles for AddDishModal. The ingredient rows, the picker and the totals card carry their own.
import { StyleSheet } from 'react-native';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';

export const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 12,
    },
    content: {
        flex: 1,
        paddingHorizontal: PAGE_PADDING,
    },
    contentInner: {
        paddingBottom: 24,
    },
    // The picture beside the name field, level with the field rather than its label.
    nameRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 14,
    },
    nameField: {
        flex: 1,
    },
    flatField: {
        marginBottom: 0,
    },
    hint: {
        ...TEXT.secondary,
        marginTop: 8,
    },
    servingsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 18,
        marginBottom: 18,
    },
    servingsLabel: {
        ...TEXT.link,
    },
    section: {
        marginTop: SECTION_GAP,
        gap: 12,
    },
    // The category: its name, the chips running to the edges, and what it does.
    categorySection: {
        gap: 10,
        marginBottom: 18,
    },
    linesCard: {
        paddingVertical: 4,
    },
    emptyText: {
        ...TEXT.secondary,
        textAlign: 'center',
        paddingVertical: 24,
    },
    footer: {
        flexDirection: 'row',
        gap: 12,
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 12,
        paddingBottom: 24,
    },
    saveNote: {
        flex: 1,
        justifyContent: 'center',
    },
    deleteButton: {
        paddingHorizontal: 22,
    },
    saveButton: {
        flex: 1,
    },
});
