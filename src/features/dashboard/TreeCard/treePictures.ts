// The drawings of the tree card. Only it needs them, so they are loaded with it and the start of the app does not wait.
import { lazy } from 'react';

/** The tree as it stands. */
export const TreeWindow = lazy(() => import('@features/tree/TreeWindow'));
/** The sack with the three seeds. */
export const SackPicture = lazy(() => import('@features/tree/SackPicture'));
