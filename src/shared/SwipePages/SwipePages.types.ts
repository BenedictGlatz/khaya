import type { ReactNode } from 'react';
import type { PageStep } from './swipeStep';

/** Props of SwipePages, the same on every platform. */
export interface SwipePagesProps {
    /** Shows the previous page (a swipe to the right); left out where there is none. */
    onPrevious?: () => void;
    /** Shows the next page (a swipe to the left); left out where there is none. */
    onNext?: () => void;
    /** Names the page shown, e.g. its first date; a new key puts the row back in the middle. */
    pageKey: string;
    /** Draws a page: -1 the previous page, 0 the one shown, 1 the next. */
    renderPage: (step: PageStep) => ReactNode;
    /** Whether the pages are cut off at the edges of the area. Off for one as wide as the screen, whose cards cast shadows. */
    isClipped?: boolean;
    testID?: string;
}
