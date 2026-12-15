import type { ReactNode } from 'react';
import type { WeekStep } from '@features/diet/weekSwipe';

/** Props of WeekSwipeArea, the same on every platform. */
export interface WeekSwipeAreaProps {
    /** Shows the previous week (a swipe to the right). */
    onPrevious: () => void;
    /** Shows the next week (a swipe to the left). */
    onNext: () => void;
    /** Names the week shown, e.g. its first date; a new key puts the row back in the middle. */
    weekKey: string;
    /** Draws a week's day row: -1 the previous week, 0 the one shown, 1 the next. */
    renderWeek: (step: WeekStep) => ReactNode;
}
