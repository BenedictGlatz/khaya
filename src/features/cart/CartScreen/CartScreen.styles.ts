// Styles for CartScreen. The list's parts (summary, sections, rows) carry their own.
import { StyleSheet } from 'react-native';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';

export const styles = StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: { flex: 1, paddingTop: TOP_FADE_HEIGHT },
    header: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 12,
    },

    scrollView: { flex: 1 },
    // The summary card keeps its distance to the first section.
    scrollContent: { paddingHorizontal: PAGE_PADDING, paddingTop: 4, gap: 22 },

    // Empty state
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyTitle: { ...TEXT.cardTitle, marginTop: 16, marginBottom: 8 },
    emptySubtitle: { ...TEXT.secondary, textAlign: 'center' },

    // Footer
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: PAGE_PADDING,
        paddingVertical: 12,
        borderTopWidth: 1,
    },
    footerLabel: { ...TEXT.label },
    footerTotal: { ...TEXT.cardTitle },
});
