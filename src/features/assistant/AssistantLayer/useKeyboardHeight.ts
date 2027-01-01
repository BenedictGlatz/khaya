import { useEffect, useState } from 'react';

/**
 * How much of the screen the keyboard covers in the browser. An iPhone lays it over the page without making the page smaller.
 * @returns The height in points, 0 without a keyboard
 */
export const useKeyboardHeight = (): number => {
    const [height, setHeight] = useState(0);
    useEffect(() => {
        const viewport = typeof window === 'undefined' ? null : window.visualViewport;
        if (!viewport) return undefined;
        const measure = (): void => setHeight(Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop)));
        viewport.addEventListener('resize', measure);
        viewport.addEventListener('scroll', measure);
        return () => {
            viewport.removeEventListener('resize', measure);
            viewport.removeEventListener('scroll', measure);
        };
    }, []);
    return height;
};
