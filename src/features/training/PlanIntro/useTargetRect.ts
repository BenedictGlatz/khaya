import { useEffect, useState } from 'react';
import type { IntroTargetMap, IntroTargetName } from './IntroTargets';

/** Where something is on the screen. */
export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

const LOOK_MS = 90;
// Less than this is only rounding.
const STILL_WITHIN = 0.6;

const isSame = (one: Rect | null, other: Rect): boolean =>
    one !== null && (['x', 'y', 'width', 'height'] as const).every(key => Math.abs(one[key] - other[key]) < STILL_WITHIN);

/**
 * Where a target of the introduction is. It is looked up again and again, as the sheet slides in, pages turn and lists scroll.
 * @param targets - The targets of the sheet
 * @param name - The one to find
 * @returns Its place once it stands still; null until then
 */
export const useTargetRect = (targets: IntroTargetMap, name: IntroTargetName): Rect | null => {
    const [found, setFound] = useState<{ name: IntroTargetName; rect: Rect } | null>(null);
    useEffect(() => {
        let last: Rect | null = null;
        const look = (): void => targets.get(name)?.measureInWindow((x, y, width, height) => {
            const rect = { x, y, width, height };
            const isStill = width > 0 && isSame(last, rect);
            last = rect;
            if (isStill) setFound(before => (before?.name === name && isSame(before.rect, rect) ? before : { name, rect }));
        });
        look();
        const timer = setInterval(look, LOOK_MS);
        return () => clearInterval(timer);
    }, [targets, name]);
    return found?.name === name ? found.rect : null;
};
