// Draws clumps, things and wedges on the canvas. Their paths are made once; the leaves of the large
// trees are even drawn once as small pictures, which are then only moved.
import type { MovingPart } from './parts';
import type { Fill } from './screenSkeleton';

interface Picture {
    image: HTMLCanvasElement;
    x: number;
    y: number;
    width: number;
    height: number;
}

interface PreparedFill {
    path: Path2D;
    color: string;
    rule: CanvasFillRule;
}

/** Draws parts. */
export interface PartArt {
    /** Gets a part ready; with a pixel ratio as a picture, else as paths. */
    prepare: (part: MovingPart, pictureRatio: number | null) => void;
    draw: (pen: CanvasRenderingContext2D, part: MovingPart, x: number, y: number, size: number) => void;
}

const PICTURE_MARGIN = 2;
const PICTURE_SHARPNESS = 1.1;

const circlePath = (radius: number): string => {
    const r = radius.toFixed(1);
    return `M-${r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 -${r} 0z`;
};

// Among shapes paired by hand the sun is always round: its light, and around the new one a rim.
const sunFills = (sun: MovingPart): Fill[] => {
    const rim: Fill = { path: circlePath(sun.radius), tone: sun.isAmongShapes ? 'crownLight' : 'light' };
    return sun.isAmongShapes ? [rim, { path: circlePath(Number(sun.radius.toFixed(1)) * 0.6), tone: 'light' }] : [rim];
};

const drawPicture = (fills: readonly PreparedFill[], outline: string, pixelRatio: number): Picture | null => {
    let [left, top, right, bottom] = [1e9, 1e9, -1e9, -1e9];
    for (const [, x, y] of outline.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)) {
        left = Math.min(left, Number(x));
        right = Math.max(right, Number(x));
        top = Math.min(top, Number(y));
        bottom = Math.max(bottom, Number(y));
    }
    const image = document.createElement('canvas');
    const ratio = pixelRatio * PICTURE_SHARPNESS;
    image.width = Math.ceil((right - left + 2 * PICTURE_MARGIN) * ratio);
    image.height = Math.ceil((bottom - top + 2 * PICTURE_MARGIN) * ratio);
    const pen = image.getContext('2d');
    if (!pen) return null;
    pen.setTransform(ratio, 0, 0, ratio, (PICTURE_MARGIN - left) * ratio, (PICTURE_MARGIN - top) * ratio);
    for (const { path, color, rule } of fills) {
        pen.fillStyle = color;
        pen.fill(path, rule);
    }
    return { image, x: left - PICTURE_MARGIN, y: top - PICTURE_MARGIN, width: image.width / ratio, height: image.height / ratio };
};

/**
 * Prepares the drawing of parts.
 * @param tones - The tree's colours
 * @param hasRoundSun - Whether the sun is among shapes paired by hand
 * @returns The art
 */
export const createPartArt = (tones: Readonly<Record<string, string>>, hasRoundSun: boolean): PartArt => {
    const paths = new Map<MovingPart, PreparedFill[]>();
    const pictures = new Map<MovingPart, Picture>();
    return {
        prepare: (part, pictureRatio) => {
            const fills = hasRoundSun && part.name === 'sun' ? sunFills(part) : part.fills;
            const outline = fills[0]?.path;
            if (!outline) return;
            const prepared = fills.map(({ path, tone, hasHoles }): PreparedFill => ({ path: new Path2D(path), color: tones[tone] ?? '', rule: hasHoles ? 'evenodd' : 'nonzero' }));
            const picture = pictureRatio === null ? null : drawPicture(prepared, outline, pictureRatio);
            if (picture) pictures.set(part, picture);
            else paths.set(part, prepared);
        },
        draw: (pen, part, x, y, size) => {
            const picture = pictures.get(part);
            pen.save();
            pen.translate(x, y);
            pen.scale(size, size);
            if (picture) pen.drawImage(picture.image, picture.x, picture.y, picture.width, picture.height);
            for (const { path, color, rule } of picture ? [] : paths.get(part) ?? []) {
                pen.fillStyle = color;
                pen.fill(path, rule);
            }
            pen.restore();
        },
    };
};
