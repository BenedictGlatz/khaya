import type { ReactNode } from 'react';

/** Props of WeekSwipeArea, the same on every platform. */
export interface WeekSwipeAreaProps {
    /** Shows the previous week (a swipe to the right). */
    onPrevious: () => void;
    /** Shows the next week (a swipe to the left). */
    onNext: () => void;
    /** The date controls the swipe covers: the month row and the day row. */
    children: ReactNode;
}
