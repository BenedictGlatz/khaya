import { useCallback, useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView } from 'react-native';

/** What the scrolled list takes. */
export interface StayAtEnd {
    ref: RefObject<ScrollView | null>;
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
    onContentSizeChange: () => void;
    onLayout: () => void;
}

// So close to the end still counts as being there.
const NEAR_END = 40;

/**
 * Keeps a list at its end while it grows or gets smaller, as with the keyboard, unless the user scrolled up to read.
 * @param news - Something that changes when there is news to show in any case
 * @returns Props for the list
 */
export const useStayAtEnd = (news: string): StayAtEnd => {
    const ref = useRef<ScrollView | null>(null);
    const isAtEnd = useRef(true);
    const lastOffset = useRef(0);
    const stay = useCallback((): void => {
        if (isAtEnd.current) ref.current?.scrollToEnd({ animated: false });
    }, []);
    useEffect(() => {
        isAtEnd.current = true;
        stay();
    }, [news, stay]);
    const onScroll = useCallback(({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }: NativeSyntheticEvent<NativeScrollEvent>): void => {
        const isNearEnd = contentSize.height - layoutMeasurement.height - contentOffset.y < NEAR_END;
        // Only scrolling up leaves the end. While the keyboard comes up the list may have shrunk once more before this is told.
        const isScrolledUp = contentOffset.y < lastOffset.current;
        isAtEnd.current = isNearEnd || (isAtEnd.current && !isScrolledUp);
        lastOffset.current = contentOffset.y;
    }, []);
    return { ref, onScroll, onContentSizeChange: stay, onLayout: stay };
};
