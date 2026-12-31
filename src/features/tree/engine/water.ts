// The poured water: drops leave the supply, fall in a curve, draw rings on the ground and soak in.
import { clamp, easeOut, mix, part, smooth } from './maths';
import type { SceneHost } from './host';
import type { StageView } from './stageView';

const DROP = 'M0-15C1-15 1.500-14 2-12.500C4-7 9-2 9 4.500C9 10 5 13.500 0 13.500S-9 10-9 4.500C-9-2-4-7-2-12.500C-1.500-14-1-15 0-15Z';
const DROP_GLEAM = 'M-5 4.500C-5 1-3.500-2-1.500-5';
// Where each drop lands, as a share of the spread to both sides of the foot.
const SIDES = [0.42, -0.5, 0.82, -0.9, 0.16, -0.26, 0.62];
/** How long a drop falls, in seconds. */
export const FALL_SECONDS = 0.52;
const DEGREES = 57.3;
const SCREEN_EDGE = 22;

interface Drop {
    x: number;
    y: number;
    size: number;
    /** When it leaves, in seconds. */
    leaves: number;
}

/** The water of one watering. */
export interface Water {
    /** When the last drop leaves, in seconds. */
    lastLeaves: number;
    /** Draws the water at a moment, in seconds since the tap. */
    draw: (time: number) => void;
}

const setAll = (element: Element, attributes: Record<string, number | string>): void => {
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
};

/**
 * Prepares the water for some points: more points, more and larger drops.
 * @param host - The scene's elements
 * @param view - The stage that is watered
 * @param points - The points poured
 * @returns The water
 */
export const pourWater = (host: SceneHost, view: StageView, points: number): Water => {
    const strength = clamp(points / 100);
    const count = 1 + Math.round(strength * 6);
    const size = mix(0.72, 1.12, Math.sqrt(strength));
    const supply = host.supply.getBoundingClientRect();
    const scene = host.root.getBoundingClientRect();
    const startX = supply.left - scene.left + supply.width / 2;
    const startY = supply.top - scene.top + 62;
    const drops: Drop[] = [];
    for (let index = 0; index < count; index += 1) {
        const x = view.foot[0] + (SIDES[index] ?? 0) * view.landing.spread * (count === 1 ? 0.55 : 1);
        drops.push({
            x: clamp(x, SCREEN_EDGE, view.width - SCREEN_EDGE),
            y: view.landing.y + (index % 3) * 4 * view.scale,
            size: size * (1 - (index % 3) * 0.1),
            leaves: count > 1 ? (0.4 * index) / (count - 1) : 0,
        });
    }
    host.water.innerHTML = `<g class="tree-fall"><path d="${DROP}" fill="var(--tree-water)"/><path d="${DROP_GLEAM}" fill="none" stroke="var(--tree-gleam)" stroke-width="2.600" stroke-linecap="round" opacity=".8"/></g>`.repeat(count);
    host.wet.innerHTML = '<ellipse class="tree-damp" fill="var(--tree-wet)"/>'.repeat(2)
        + '<ellipse class="tree-ripple" fill="none" stroke="var(--tree-gleam)" stroke-width="2.500"/>'.repeat(count);
    const falling = [...host.water.querySelectorAll<SVGGElement>('.tree-fall')];
    const ripples = [...host.wet.querySelectorAll<SVGEllipseElement>('.tree-ripple')];
    const damp = [...host.wet.querySelectorAll<SVGEllipseElement>('.tree-damp')];

    const drawFalling = (drop: Drop, element: SVGGElement, time: number): void => {
        const share = (time - drop.leaves) / FALL_SECONDS;
        if (share <= 0 || share >= 1.12) {
            element.style.opacity = '0';
            return;
        }
        const way = Math.min(1, share);
        const x = mix(startX, drop.x, 1 - (1 - way) ** 2.2);
        const y = mix(startY, drop.y, way ** 2.1);
        // The drop points where it flies.
        const speedX = (drop.x - startX) * 2.2 * (1 - way) ** 1.2;
        const speedY = (drop.y - startY) * 2.1 * way ** 1.1 + 40;
        const appears = clamp(share * 6);
        const flattens = 1 - clamp((share - 1) / 0.12);
        const turn = -Math.atan2(speedX, speedY) * DEGREES * (1 - way);
        element.style.opacity = '1';
        element.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - 8 * drop.size * flattens).toFixed(1)}) rotate(${turn.toFixed(1)}) `
            + `scale(${(drop.size * appears).toFixed(2)} ${(drop.size * appears * flattens).toFixed(2)})`);
    };
    const drawRipple = (drop: Drop, element: SVGEllipseElement, time: number): void => {
        const share = part(time, drop.leaves + FALL_SECONDS, drop.leaves + FALL_SECONDS + 0.6);
        const radius = (14 + 26 * drop.size) * easeOut(share);
        element.style.opacity = String(share > 0 && share < 1 ? (1 - share) * 0.85 : 0);
        setAll(element, { cx: drop.x, cy: drop.y, rx: radius, ry: radius * 0.3 });
    };
    const drawDamp = (time: number): void => {
        const spreads = easeOut(part(time, FALL_SECONDS, FALL_SECONDS + 0.5));
        const left = 1 - smooth(part(time, FALL_SECONDS + 0.55, FALL_SECONDS + 1.15));
        damp.forEach((element, index) => {
            const radius = view.landing.spread * mix(0.45, 1.15, strength) * (index ? 0.62 : 1) * spreads * mix(0.7, 1, left);
            element.style.opacity = String(spreads * left * 0.4);
            setAll(element, { cx: view.foot[0], cy: view.landing.y + 2, rx: radius, ry: radius * 0.17 });
        });
    };
    return {
        lastLeaves: drops[drops.length - 1]?.leaves ?? 0,
        draw: (time) => {
            drops.forEach((drop, index) => {
                const fallingDrop = falling[index];
                const ripple = ripples[index];
                if (fallingDrop) drawFalling(drop, fallingDrop, time);
                if (ripple) drawRipple(drop, ripple, time);
            });
            drawDamp(time);
        },
    };
};
