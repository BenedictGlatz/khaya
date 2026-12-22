import type { Edge } from 'react-native-safe-area-context';

/**
 * The safe-area edges a screen with the bottom bar pads itself for. The bottom is left out:
 * the bar keeps clear of the home indicator itself, at the same height on every screen (#423).
 */
export const TAB_SCREEN_EDGES: readonly Edge[] = ['top', 'left', 'right'];
