// How the world of the next stage opens around the tree: each tree has a gesture of its own, a
// crescent around the moon, a snail for the curl, and the rising sun.
import type { TreeSeed } from '@core/tree';
import { easeOut, mix, part, smooth } from './maths';
import { SCENE_COLORS } from './palette';
import { setClip } from './stageView';
import type { StageView } from './stageView';

interface Opening {
    lightX: number;
    lightY: number;
    ground: number;
    /** As far as the opening must reach. */
    reach: number;
}

const circle = (x: number, y: number, radius: number): string => {
    const r = radius.toFixed(1);
    const across = (2 * radius).toFixed(1);
    return `M${(x - radius).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 1 ${across} 0a${r} ${r} 0 1 1 ${(-2 * radius).toFixed(1)} 0z`;
};

// The edge runs outwards in a spiral and curls up at its end, like a young fern.
const snail = ({ lightX, lightY, reach }: Opening, share: number, rim: number, growth: number): string => {
    const steps = 90;
    const radius = (reach * growth + rim * 0.9) / 0.52;
    const turn = -2.1 * Math.PI * (1 - smooth(share)) + rim * 0.012;
    let path = '';
    for (let step = 0; step <= steps; step += 1) {
        const along = step / steps;
        const distance = radius * (0.52 + 0.48 * along * along * (3 - 2 * along));
        const angle = turn + along * 2 * Math.PI;
        path += `${step ? 'L' : 'M'}${(lightX + Math.cos(angle) * distance).toFixed(1)} ${(lightY + Math.sin(angle) * distance).toFixed(1)}`;
    }
    const head = (radius * 0.24).toFixed(1);
    return `${path}A${head} ${head} 0 0 1 ${(lightX + Math.cos(turn) * radius * 0.52).toFixed(1)} ${(lightY + Math.sin(turn) * radius * 0.52).toFixed(1)}z`;
};

/**
 * The shape in which a tree's new world opens.
 * @param seed - The tree
 * @param share - How far it is open, 0 to 1
 * @param rim - How much wider: the bands of light run ahead of the world
 * @param opening - Where the light and the ground are
 * @returns An SVG path; empty while closed
 */
export const openingPath = (seed: TreeSeed, share: number, rim: number, opening: Opening): string => {
    if (share <= 0) return '';
    const { lightX, lightY, ground, reach } = opening;
    const growth = share * share * (2.4 - 1.4 * share);
    if (seed === 'moon') {
        // The light is wide on one side only and wanders around the moon.
        const angle = mix(0.35, 1.45, smooth(share)) * Math.PI;
        const shift = rim * 0.86;
        return circle(lightX + Math.cos(angle) * shift, lightY + Math.sin(angle) * shift, reach * growth + rim);
    }
    if (seed === 'curl') return snail(opening, share, rim, growth);
    // The sun rises from the ground and opens in rings.
    return circle(lightX, mix(ground, lightY, easeOut(part(share, 0, 0.6))), reach * growth * 1.25 + rim);
};

const BAND_COUNT = 3;
// The innermost shape has the colour of the air; it is a little smaller than the world, so no seam shows.
const AIR_RIM = -1.5;

/**
 * Opens the world of the next stage.
 * @param gesture - The SVG the bands of light are drawn in
 * @param view - The next stage
 * @param share - How far, 0 to 1
 */
export const openWorld = (gesture: SVGSVGElement, view: StageView, share: number): void => {
    const colors = SCENE_COLORS[view.seed];
    if (!gesture.children.length) gesture.innerHTML = [...colors.bands, 'var(--tree-air)'].map((color) => `<path fill="${color}"/>`).join('');
    const [lightX, lightY] = view.light;
    const opening = {
        lightX, lightY, ground: view.foot[1],
        reach: Math.hypot(Math.max(lightX, view.width - lightX), Math.max(lightY, view.height - lightY)) + 20,
    };
    const widest = view.width * 0.2 * smooth(part(share, 0, 0.22)) * mix(1, 1.7, share);
    [...gesture.children].forEach((band, index) => {
        const rim = index === BAND_COUNT ? AIR_RIM : (widest * (BAND_COUNT - index)) / BAND_COUNT;
        band.setAttribute('d', share > 0 && share < 1 ? openingPath(view.seed, share, rim, opening) : '');
    });
    // The clip of a layer is measured from the layer's own corner.
    const clipFrom = (left: number, top: number): string => {
        if (share >= 1) return 'none';
        if (share <= 0) return 'inset(100%)';
        return `path("${openingPath(view.seed, share, 0, { ...opening, lightX: lightX - left, lightY: lightY - top, ground: opening.ground - top })}")`;
    };
    setClip(view.back, clipFrom(0, 0));
    for (const layer of ['clouds', 'craft'] as const) setClip(view.layers[layer], clipFrom(...(view.places[layer] ?? [0, 0])));
};
