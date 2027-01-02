import { useEffect, useState } from 'react';

/** The part of the page that can be seen while the keyboard is open. */
export interface VisibleArea {
    /** How far the browser moved the page up to show the field. */
    top: number;
    /** How much of the page the keyboard covers at its lower edge, 0 without one. */
    keyboard: number;
}

const ALL: VisibleArea = { top: 0, keyboard: 0 };

/**
 * What can be seen of the page in the browser. An iPhone lays the keyboard over the page without making it smaller, and
 * moves the page up behind it.
 * @returns The area, in points
 */
export const useVisibleArea = (): VisibleArea => {
    const [area, setArea] = useState(ALL);
    useEffect(() => {
        const viewport = typeof window === 'undefined' ? null : window.visualViewport;
        if (!viewport) return undefined;
        const measure = (): void => {
            const top = Math.max(0, Math.round(viewport.offsetTop));
            const keyboard = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
            setArea(now => (now.top === top && now.keyboard === keyboard ? now : { top, keyboard }));
        };
        viewport.addEventListener('resize', measure);
        viewport.addEventListener('scroll', measure);
        return () => {
            viewport.removeEventListener('resize', measure);
            viewport.removeEventListener('scroll', measure);
        };
    }, []);
    return area;
};
