import type { Edges } from 'react-native-safe-area-context';

/**
 * The safe-area edges a page with the bottom bar pads itself for. The bottom is left to
 * `BottomBarSpace`. Every edge is named: on the web the library also pads those left out (#424).
 */
export const TAB_SCREEN_EDGES: Edges = { top: 'additive', left: 'additive', right: 'additive', bottom: 'off' };

/** The same for a page that draws under the status bar itself, as the shopping list. */
export const SIDE_EDGES: Edges = { top: 'off', left: 'additive', right: 'additive', bottom: 'off' };
