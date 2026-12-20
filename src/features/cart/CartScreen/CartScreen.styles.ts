// Styles for CartScreen. The list's parts (hero, sections, rows) carry their own.
import { StyleSheet } from 'react-native';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';

export const styles = StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: { flex: 1, paddingTop: TOP_FADE_HEIGHT },

    scrollView: { flex: 1 },
    scrollContent: { paddingHorizontal: PAGE_PADDING, paddingTop: 8, gap: 16 },
    // The link sits close under the hero, at its right.
    selectAll: { alignSelf: 'flex-end', marginTop: -6, marginBottom: -6, paddingVertical: 6 },
    selectAllText: { ...TEXT.link },
    // Room under the last row; the groups' headers bring their own room above.
    listCard: { paddingTop: 4, paddingBottom: 8 },

    loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { ...TEXT.secondary },
    empty: { flex: 1, justifyContent: 'center', paddingHorizontal: PAGE_PADDING },

    footer: { paddingHorizontal: PAGE_PADDING, paddingVertical: 12 },
});
