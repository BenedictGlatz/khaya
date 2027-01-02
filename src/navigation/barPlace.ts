import type { NavigationState } from '@react-navigation/native';

/**
 * Whether the bottom bar shows, and what lies under it: the tabs, or a page opened over them. The page with the
 * conversation has the chameleon itself, so none sits on the bar there.
 */
export type BarPlace = 'hidden' | 'tabs' | 'covered' | 'conversation';

/**
 * Where the bottom bar stands for the pages open now. It is hidden until the tabs exist: on the
 * welcome screen and in the first profile setup there is nowhere to go.
 * @param state - The root stack's state
 * @returns The bar's place
 */
export const barPlaceOf = (state: Pick<NavigationState, 'index' | 'routes'> | undefined): BarPlace => {
    if (!state?.routes.some(route => route.name === 'Tabs')) return 'hidden';
    const shown = state.routes[state.index]?.name;
    return shown === 'Tabs' ? 'tabs' : shown === 'Conversation' ? 'conversation' : 'covered';
};
