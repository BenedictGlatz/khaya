// Draws the changing tree on a canvas: one for the drawing, one that shows part of it while an edge
// of light or colour runs through it. A device that cannot keep up gets a coarser canvas, not a jerky tree.
import { contourPath } from './contour';
import type { EdgeContour, LightEdge, TreePainter } from './transformation';
import { leavingContours, outsideOf, painterLayer, risingContours } from './transformation';

const FINEST = 2;
const SLOW_FRAME_MS = 18.5;
const SLOW_FRAMES_ALLOWED = 2;

/** What to draw on the canvas. */
export interface CanvasDrawing {
    /** Gets everything ready that can be drawn ahead. */
    prepare: (pixelRatio: number) => void;
    draw: (time: number, pen: CanvasRenderingContext2D) => void;
}

/**
 * Creates a painter with a canvas.
 * @param width - The scene's width
 * @param height - The scene's height
 * @param drawing - What to draw
 * @returns The painter
 */
export const createCanvasPainter = (width: number, height: number, drawing: CanvasDrawing): TreePainter => {
    const element = painterLayer();
    const coarsest = window.devicePixelRatio > 2 ? 1.5 : 1;
    let pixelRatio = Math.min(FINEST, window.devicePixelRatio || 1);
    let lastFrameAt = 0;
    let slowFrames = 0;
    let drawnTime = -1;
    const addCanvas = (): HTMLCanvasElement => {
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * pixelRatio);
        canvas.height = Math.round(height * pixelRatio);
        canvas.style.cssText = `width:${width}px;height:${height}px`;
        element.append(canvas);
        return canvas;
    };
    const whole = addCanvas();
    const cut = addCanvas();
    const wholePen = whole.getContext('2d');
    const cutPen = cut.getContext('2d');
    drawing.prepare(pixelRatio);

    const adaptToDevice = (): void => {
        if (pixelRatio <= coarsest) return;
        const now = performance.now();
        if (lastFrameAt) slowFrames = now - lastFrameAt > SLOW_FRAME_MS ? slowFrames + 1 : Math.max(0, slowFrames - 0.2);
        lastFrameAt = now;
        if (slowFrames <= SLOW_FRAMES_ALLOWED) return;
        pixelRatio = Math.max(coarsest, pixelRatio - 0.5);
        slowFrames = 0;
        for (const canvas of [whole, cut]) {
            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
        }
        drawnTime = -1;
    };
    const showCut = (contours: readonly EdgeContour[], pathOf: (limit: number) => string, rule: CanvasFillRule): void => {
        whole.style.display = 'none';
        cut.style.display = '';
        if (!cutPen) return;
        cutPen.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        cutPen.globalAlpha = 1;
        cutPen.clearRect(0, 0, width, height);
        for (const { limit, opacity } of contours) {
            const path = pathOf(limit);
            if (!path) continue;
            cutPen.save();
            cutPen.clip(new Path2D(path), rule);
            cutPen.globalAlpha = opacity;
            cutPen.drawImage(whole, 0, 0, width, height);
            cutPen.restore();
        }
    };
    return {
        element,
        draw: (time) => {
            adaptToDevice();
            if (time === drawnTime || !wholePen) return;
            wholePen.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            wholePen.clearRect(0, 0, width, height);
            drawnTime = time;
            drawing.draw(time, wholePen);
        },
        showRising: (edge: LightEdge) => showCut(edge.share > 0 ? risingContours(edge.share) : [], (limit) => contourPath(edge.grid, edge.field, limit), 'nonzero'),
        showAll: () => {
            whole.style.display = '';
            cut.style.display = 'none';
        },
        showLeaving: (edge: LightEdge) => {
            if (edge.share < 1) {
                showCut(leavingContours(edge.share), (limit) => outsideOf(edge, limit), 'evenodd');
                return;
            }
            whole.style.display = 'none';
            cut.style.display = 'none';
        },
    };
};
