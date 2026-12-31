// Styles for AddIngredientModal. The store-section field and its sheet carry their own.
import { StyleSheet } from 'react-native';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';

export const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 12 },
    content: { flex: 1, paddingHorizontal: PAGE_PADDING },
    contentInner: { gap: SECTION_GAP, paddingTop: 8, paddingBottom: 24 },
    // Inside a card the fields keep their distance by the card's gap, not their own margin.
    field: { marginBottom: 0 },
    row: { flexDirection: 'row', gap: 12 },
    // A label that wraps to two lines leaves its neighbour's field level with its own.
    levelRow: { alignItems: 'flex-end' },
    halfField: { flex: 1, marginBottom: 0 },
    pricePerKg: { ...TEXT.secondary, marginLeft: 4 },
    footer: { paddingHorizontal: PAGE_PADDING, paddingTop: 12, paddingBottom: 32 },
});
