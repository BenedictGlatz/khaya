// Styles for CartScreen. The list's parts (hero, sections, rows) carry their own.
import { StyleSheet } from 'react-native';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';

export const styles = StyleSheet.create({
    // No room at the top: the hero runs up under the status bar.
    container: { flex: 1 },
    // Ends above the bottom bar, so that the button at its lower edge does too.
    page: { flex: 1 },

    scrollView: { flex: 1 },
    scrollContent: { paddingHorizontal: PAGE_PADDING, gap: 16 },
    // The link sits close under the hero, at its right.
    selectAll: { alignSelf: 'flex-end', marginTop: 2, marginBottom: -6, paddingVertical: 6 },
    selectAllText: { ...TEXT.link },
    // Room under the last row; the groups' headers bring their own room above.
    listCard: { paddingTop: 4, paddingBottom: 8 },

    loadingText: { ...TEXT.secondary, textAlign: 'center' },
    // The title, and the chameleon's card right under it, as in the design.
    empty: { flex: 1, paddingHorizontal: PAGE_PADDING, gap: 18 },

});
