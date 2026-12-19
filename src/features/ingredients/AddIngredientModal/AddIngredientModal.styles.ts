// Styles for AddIngredientModal. The store-section list carries its own.
import { StyleSheet } from 'react-native';
import { TEXT } from '@theme/typography';
import { PAGE_PADDING } from '@theme/surfaces';

export const styles = StyleSheet.create({
    keyboardAvoider: { flex: 1 },
    container: { flex: 1 },
    content: { flex: 1, paddingHorizontal: PAGE_PADDING },
    section: { marginTop: 18 },
    sectionTitle: { ...TEXT.section, marginBottom: 10 },
    row: { flexDirection: 'row', gap: 12 },
    halfInput: { flex: 1 },
    thirdInput: { flex: 1 },
    calculatedPrice: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
    },
    calculatedLabel: { ...TEXT.secondary },
    calculatedValue: { ...TEXT.cardTitle },
    footer: { paddingHorizontal: PAGE_PADDING, paddingTop: 12, paddingBottom: 32 },
});
