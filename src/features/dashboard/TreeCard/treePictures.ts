// The drawings of the tree card. Only it needs them, so they are loaded with it and the start of the app does not wait.
import { lazy } from 'react';

/** The living tree, which a tap waters. */
export const TreeScene = lazy(() => import('@features/tree/TreeScene'));
/** The sack with the three seeds. */
export const SackPicture = lazy(() => import('@features/tree/SackPicture'));
