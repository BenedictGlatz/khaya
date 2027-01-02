// How much of the scene the user sees. On Start it can be scrolled away or lie on a neighbouring tab.

/** How much of a scene is on the screen. */
export interface Sight {
    /** Some of it. */
    isInSight: boolean;
    /** So much of it that what happens there is seen. */
    isWellSeen: boolean;
}

const WELL_SEEN_SHARE = 0.6;

/**
 * Watches how much of an element is on the screen.
 * @param element - The element
 * @param onChange - Called with every change, and soon after the start
 * @returns Stops watching
 */
export const watchSight = (element: HTMLElement, onChange: (sight: Sight) => void): (() => void) => {
    const observer = new IntersectionObserver((entries) => {
        const latest = entries[entries.length - 1];
        if (latest) onChange({ isInSight: latest.isIntersecting, isWellSeen: latest.intersectionRatio >= WELL_SEEN_SHARE });
    }, { threshold: [0, WELL_SEEN_SHARE] });
    observer.observe(element);
    return () => observer.disconnect();
};
