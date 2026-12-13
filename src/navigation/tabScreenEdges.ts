import type { Edge } from 'react-native-safe-area-context';

/**
 * The safe-area edges a tab screen pads itself for. The bottom is left out:
 * the bottom bar sits below the pager and keeps clear of the home indicator itself.
 */
export const TAB_SCREEN_EDGES: readonly Edge[] = ['top', 'left', 'right'];
