// The tree's page (#563, ADR 0080), loaded when it is first opened: its drawings are large, and not every start needs them.
import React, { Suspense, lazy } from 'react';
import type { ReactElement } from 'react';
import type { RootScreenProps } from './types';

const TreeScreen = lazy(() => import('@features/tree/TreeScreen'));

/**
 * The page for the root stack.
 * @param props - Screen props from the navigator
 * @returns The page, empty while it is loading
 */
export const TreePage = (props: RootScreenProps<'Tree'>): ReactElement => <Suspense fallback={null}><TreeScreen {...props} /></Suspense>;
