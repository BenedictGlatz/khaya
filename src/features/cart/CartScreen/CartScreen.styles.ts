// Styles for CartScreen. The list's parts (hero, sections, rows) carry their own.
import { StyleSheet } from 'react-native';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';

export const styles = StyleSheet.create({
    // No room at the top: the hero runs up under the status bar.
    container: { flex: 1 },

    // Pinned over the top of the screen, as tall as the status bar.
    statusStrip: { position: 'absolute', top: 0, left: 0, right: 0 },

    scrollView: { flex: 1 },
    scrollContent: { paddingHorizontal: PAGE_PADDING, gap: 16 },
    // The link sits close under the hero, at its right.
    selectAll: { alignSelf: 'flex-end', marginTop: -6, marginBottom: -6, paddingVertical: 6 },
    selectAllText: { ...TEXT.link },
    // Room under the last row; the groups' headers bring their own room above.
    listCard: { paddingTop: 4, paddingBottom: 8 },

    loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { ...TEXT.secondary },
    // The page's title, and the chameleon's card right under it, as in the design.
    empty: { flex: 1, paddingHorizontal: PAGE_PADDING, gap: 18 },

    footer: { paddingHorizontal: PAGE_PADDING, paddingVertical: 12 },
});
