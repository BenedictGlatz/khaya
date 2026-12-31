// The way to the tree's page, for as long as the app has none (#563, ADR 0080): only the build of the web tests
// contains the page, at /#tree-page. Metro puts the variable's value in and drops the import everywhere else.
import React, { Suspense, lazy } from 'react';
import type { ReactElement } from 'react';
import { savePointsOfDay } from '@core/storage';
import { toLocalISODate } from '@core/utils/dates';
import type { RootScreenProps } from './types';

const TreeScreen = process.env.EXPO_PUBLIC_TREE_LAB === '1' ? lazy(() => import('@features/tree/TreeScreen')) : null;

const LazyTreePage = (props: RootScreenProps<'Tree'>): ReactElement | null =>
    (TreeScreen ? <Suspense fallback={null}><TreeScreen {...props} /></Suspense> : null);

/** The page for the root stack, or null where the app does not have it. */
export const TreePage = TreeScreen ? LazyTreePage : null;

const TABS_FIRST_MS = 300;
let wasOpened = false;

/**
 * Opens the tree's page when the address asks for it. `/#tree-page:50` lets today earn 50 points first: the score of the
 * day, which gives them later, is not there yet.
 * @param open - Opens the page
 */
export const openTreeFromAddress = (open: () => void): void => {
    const address = /^#tree-page(?::(\d+))?$/.exec(globalThis.location?.hash ?? '');
    if (!TreePage || !address || wasOpened) return;
    wasOpened = true;
    const points = address[1];
    // The tabs come first, as when the page is opened by hand: the bottom bar is theirs.
    const openSoon = (): void => { setTimeout(open, TABS_FIRST_MS); };
    if (points === undefined) openSoon();
    else void savePointsOfDay(toLocalISODate(new Date()), Number(points)).then(openSoon);
};
