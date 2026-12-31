// Every moving edge of light on the tree is a contour line: the data say for a coarse grid how far
// each cell is from the foot, and the line around all cells up to a limit is drawn as a soft path.
import type { StageData } from '../data/treeData.types';
import { at, clamp } from './maths';

/** A grid laid over the picture: its corner, the size of a cell, and how many there are. */
export interface Grid {
    x: number;
    y: number;
    cell: number;
    columns: number;
    rows: number;
}

/** The two fields of a stage: the way from the foot, and the distance to the outline. */
export interface TreeFields extends Grid {
    reach: Float32Array;
    distance: Float32Array;
}

const NONE = -1;
// The largest way in the data, and the largest distance for the small drawings and the big ones.
const MOST_REACH = 1.3;
const MOST_DISTANCE = { young: 60, old: 100 };
const FIRST_OLD_STAGE = 6;

const readField = (packed: string, columns: number, rows: number, low: number, high: number): Float32Array => {
    const bytes = atob(packed);
    const raw = new Float32Array(columns * rows);
    for (let index = 0; index < raw.length; index += 1) raw[index] = low + (bytes.charCodeAt(index) / 255) * (high - low);
    // Each cell takes some of its neighbours, so the lines come out round.
    const soft = new Float32Array(columns * rows);
    for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
            let sum = 0;
            let weights = 0;
            for (let down = -1; down < 2; down += 1) {
                for (let right = -1; right < 2; right += 1) {
                    const x = column + right;
                    const y = row + down;
                    if (x < 0 || y < 0 || x >= columns || y >= rows) continue;
                    const weight = (2 - Math.abs(down)) * (2 - Math.abs(right));
                    sum += at(raw, y * columns + x) * weight;
                    weights += weight;
                }
            }
            soft[row * columns + column] = sum / weights;
        }
    }
    return soft;
};

/**
 * Unpacks a stage's fields.
 * @param data - The stage
 * @param stage - Its number: the big drawings have a wider range
 * @returns The fields and their grid, in points of the drawing
 */
export const readFields = (data: StageData, stage: number): TreeFields => {
    const [x, y, cell, columns, rows] = data.grid;
    const most = stage < FIRST_OLD_STAGE ? MOST_DISTANCE.young : MOST_DISTANCE.old;
    return {
        x, y, cell, columns, rows,
        reach: readField(data.reach, columns, rows, 0, MOST_REACH),
        distance: readField(data.distance, columns, rows, -most, most),
    };
};

/**
 * A field's value between its cells; outside the grid the distance goes on growing.
 * @param grid - The grid
 * @param field - Its values
 * @param x - Where, in cells
 * @param y - Where, in cells
 * @returns The value there
 */
export const fieldValueAt = (grid: Grid, field: Float32Array, x: number, y: number): number => {
    const insideX = clamp(x, 0, grid.columns - 1.001);
    const insideY = clamp(y, 0, grid.rows - 1.001);
    const column = Math.floor(insideX);
    const row = Math.floor(insideY);
    const right = insideX - column;
    const down = insideY - row;
    const index = row * grid.columns + column;
    const upper = at(field, index) * (1 - right) + at(field, index + 1) * right;
    const lower = at(field, index + grid.columns) * (1 - right) + at(field, index + grid.columns + 1) * right;
    return upper * (1 - down) + lower * down + Math.hypot(x - insideX, y - insideY) * grid.cell;
};

/**
 * The line around all cells whose value is up to a limit.
 * @param grid - Where the cells lie; the path comes out in these points
 * @param field - Their values
 * @param limit - The limit
 * @returns An SVG path of soft closed curves, the inside on the right; empty when no cell is inside
 */
export const contourPath = (grid: Grid, field: Float32Array, limit: number): string => {
    const { columns, rows } = grid;
    const stride = columns + 2;
    // The line crosses the sides of the cells. Each side has a number: from corner (x, y) to the right (0) or down (1).
    const nextSide = new Int32Array(2 * stride * (rows + 2)).fill(NONE);
    const crossings = new Map<number, readonly [number, number]>();
    const starts: number[] = [];
    const valueAt = (x: number, y: number): number => (x < 0 || y < 0 || x >= columns || y >= rows ? Infinity : at(field, y * columns + x));
    const side = (x: number, y: number, isDown: 0 | 1): number => {
        const id = 2 * ((y + 1) * stride + x + 1) + isDown;
        if (!crossings.has(id)) {
            const from = valueAt(x, y);
            const to = isDown ? valueAt(x, y + 1) : valueAt(x + 1, y);
            const share = from === Infinity || to === Infinity ? 0.5 : (limit - from) / (to - from);
            crossings.set(id, [grid.x + (x + (isDown ? 0 : share)) * grid.cell, grid.y + (y + (isDown ? share : 0)) * grid.cell]);
        }
        return id;
    };
    const link = (from: number, to: number): void => {
        nextSide[from] = to;
        starts.push(from);
    };
    for (let y = -1; y < rows; y += 1) {
        for (let x = -1; x < columns; x += 1) {
            const topLeft = valueAt(x, y) <= limit;
            const topRight = valueAt(x + 1, y) <= limit;
            const bottomRight = valueAt(x + 1, y + 1) <= limit;
            const bottomLeft = valueAt(x, y + 1) <= limit;
            if (topLeft === topRight && topRight === bottomRight && bottomRight === bottomLeft) continue;
            const top = (): number => side(x, y, 0);
            const right = (): number => side(x + 1, y, 1);
            const bottom = (): number => side(x, y + 1, 0);
            const left = (): number => side(x, y, 1);
            // The inside always lies to the right of the direction the line runs in.
            if (topLeft && !bottomLeft) {
                if (topRight) {
                    if (bottomRight) link(bottom(), left());
                    else link(right(), left());
                } else if (bottomRight) {
                    link(top(), left());
                    link(bottom(), right());
                } else link(top(), left());
            } else if (!topLeft && bottomLeft) {
                if (bottomRight) {
                    if (topRight) link(left(), top());
                    else link(left(), right());
                } else if (topRight) {
                    link(left(), bottom());
                    link(right(), top());
                } else link(left(), bottom());
            } else if (topLeft && bottomLeft) {
                if (topRight) link(right(), bottom());
                else if (bottomRight) link(top(), right());
                else link(top(), bottom());
            } else if (topRight && bottomRight) link(bottom(), top());
            else if (topRight) link(right(), top());
            else link(bottom(), right());
        }
    }
    return softLoops(starts, nextSide, crossings);
};

// Follows the crossings around each loop and draws curves through the middles between them.
const softLoops = (starts: readonly number[], nextSide: Int32Array, crossings: ReadonlyMap<number, readonly [number, number]>): string => {
    let path = '';
    for (const start of starts) {
        if (at(nextSide, start) < 0) continue;
        const loop: (readonly [number, number])[] = [];
        let current = start;
        while (current >= 0 && at(nextSide, current) >= 0) {
            loop.push(crossings.get(current) ?? [0, 0]);
            const following = at(nextSide, current);
            nextSide[current] = NONE;
            current = following;
        }
        const first = loop[0];
        const last = loop[loop.length - 1];
        if (loop.length < 3 || !first || !last) continue;
        path += `M${((last[0] + first[0]) / 2).toFixed(1)} ${((last[1] + first[1]) / 2).toFixed(1)}`;
        loop.forEach((point, index) => {
            const following = loop[(index + 1) % loop.length] ?? first;
            path += `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${((point[0] + following[0]) / 2).toFixed(1)} ${((point[1] + following[1]) / 2).toFixed(1)}`;
        });
        path += 'z';
    }
    return path;
};
