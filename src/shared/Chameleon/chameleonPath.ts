/** A point of the drawing. */
export interface PathPoint {
    x: number;
    y: number;
}

/**
 * The points of a shape whose path is one start and then steps from point to point, as in chameleonArt.ts.
 * @param path - The SVG path
 * @returns Its points
 */
export const pathPoints = (path: string): PathPoint[] => {
    const numbers = (path.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const points: PathPoint[] = [];
    let x = 0;
    let y = 0;
    for (let index = 0; index + 1 < numbers.length; index += 2) {
        x += numbers[index] ?? 0;
        y += numbers[index + 1] ?? 0;
        points.push({ x, y });
    }
    return points;
};
