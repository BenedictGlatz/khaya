// The scene's elements in the page, from back to front. Everything the animations move is one of them.
import type { TreeSeed } from '@core/tree';
import { addSceneStyles, applySceneColors } from './sceneStyles';

const SVG = 'http://www.w3.org/2000/svg';
// The outline of the water drop that shows the waiting points.
const DROP = 'M63.500 5.200C65.400 4.600 66.700 6 66.500 7.900C65.200 21 71.500 31 79 43.500C86.300 55.500 92 66 92 79C92 103.500 73.500 120 50 120C26.500 120 8 103.500 8 79C8 44 38 13.500 63.500 5.200Z';
let hostCount = 0;

/** The elements of one scene. */
export interface SceneHost {
    root: HTMLElement;
    /** The tree's world, and the one it changes into: each has a part behind the water and one before it. */
    back: HTMLElement;
    cover: HTMLElement;
    gesture: SVGSVGElement;
    nextBack: HTMLElement;
    wet: SVGSVGElement;
    front: HTMLElement;
    nextFront: HTMLElement;
    water: SVGSVGElement;
    /** Name of tree and stage, the height, and today's growth. */
    header: HTMLElement;
    name: HTMLElement;
    metres: HTMLElement;
    today: HTMLElement;
    /** The drop with the waiting points. */
    supply: HTMLElement;
    level: SVGGElement;
    gleam: SVGPathElement;
    count: HTMLElement;
    /** The new stage, after a change. */
    title: HTMLElement;
    titleName: HTMLElement;
    titleSentence: HTMLElement;
    hint: HTMLElement;
    /** How much the tree just grew. */
    plus: HTMLElement;
    /** Takes the taps, all over the scene. */
    tap: HTMLButtonElement;
    /** What a screen reader says after watering. */
    spoken: HTMLElement;
}

const element = <Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className: string, parent: HTMLElement): HTMLElementTagNameMap[Tag] => {
    const created = document.createElement(tag);
    created.className = className;
    parent.append(created);
    return created;
};

const svgElement = (className: string, parent: HTMLElement): SVGSVGElement => {
    const created = document.createElementNS(SVG, 'svg');
    created.setAttribute('class', className);
    created.setAttribute('aria-hidden', 'true');
    parent.append(created);
    return created;
};

const buildDrop = (parent: HTMLElement): { level: SVGGElement; gleam: SVGPathElement } => {
    const drop = svgElement('', parent);
    const clipId = `tree-drop-${(hostCount += 1)}`;
    drop.setAttribute('viewBox', '0 0 100 124');
    drop.innerHTML = `<defs><clipPath id="${clipId}"><path d="${DROP}"/></clipPath></defs>`
        + `<g clip-path="url(#${clipId})"><rect width="100" height="124" fill="var(--tree-text)" opacity=".14"/>`
        + '<g class="tree-level"><path d="M-50 4Q-25 -4 0 4T50 4T100 4T150 4V130H-50Z" fill="var(--tree-water)"/></g></g>'
        + '<path class="tree-gleam" d="M24 78C24 68 28 59 35 50" fill="none" stroke="var(--tree-gleam)" stroke-width="6" stroke-linecap="round" opacity=".7"/>';
    return { level: drop.querySelector('.tree-level') as SVGGElement, gleam: drop.querySelector('.tree-gleam') as SVGPathElement };
};

/**
 * Builds the scene's elements.
 * @param container - The element to fill
 * @param seed - The tree, for its colours
 * @param margins - Where something else stands
 * @param margins.bottomSpace - Kept free at the bottom, the safe area included; 0 keeps only that free
 * @param margins.headerLeft - Where the texts at the top begin from the left
 * @param margins.hintRight - Kept free at the right of the hint at the bottom
 * @param margins.isCard - Whether the scene is a card in a page
 * @returns The elements
 */
export const buildHost = (container: HTMLElement, seed: TreeSeed, margins: { bottomSpace?: number; headerLeft?: number; hintRight?: number; isCard?: boolean } = {}): SceneHost => {
    addSceneStyles();
    const root = element('div', 'tree-scene', container);
    applySceneColors(root, seed);
    root.classList.toggle('tree-card', margins.isCard === true);
    if (margins.bottomSpace) root.style.setProperty('--tree-bottom', `${margins.bottomSpace}px`);
    if (margins.headerLeft) root.style.setProperty('--tree-left', `${margins.headerLeft}px`);
    if (margins.hintRight) root.style.setProperty('--tree-hint-right', `${margins.hintRight}px`);
    // Without a class these four hold the layers of a stage; each of those lies over the whole scene.
    const back = element('div', '', root);
    const cover = element('div', 'tree-cover', root);
    const gesture = svgElement('tree-gesture', root);
    const nextBack = element('div', '', root);
    const wet = svgElement('tree-wet', root);
    const front = element('div', '', root);
    const nextFront = element('div', '', root);
    const water = svgElement('tree-water', root);
    const header = element('div', 'tree-header', root);
    const name = element('p', '', header);
    const metres = element('div', 'tree-metres', header);
    const today = element('p', 'tree-today', header);
    const supply = element('div', 'tree-supply', root);
    const drop = buildDrop(supply);
    const count = element('p', 'tree-count', supply);
    const title = element('div', 'tree-title', root);
    const titleName = element('h2', '', title);
    const titleSentence = element('p', '', title);
    const foot = element('div', 'tree-foot', root);
    const hint = element('p', 'tree-hint', foot);
    const plus = element('p', 'tree-plus', foot);
    const tap = element('button', 'tree-tap', root);
    tap.type = 'button';
    const spoken = element('p', 'tree-spoken', root);
    spoken.setAttribute('role', 'status');
    // For the tests, named as React Native names its testIDs on the web.
    metres.dataset.testid = 'tree-metres';
    tap.dataset.testid = 'tree-tap';
    title.dataset.testid = 'tree-title';
    count.dataset.testid = 'tree-waiting';
    return {
        root, back, cover, gesture, nextBack, wet, front, nextFront, water, header, name, metres, today, supply, ...drop, count,
        title, titleName, titleSentence, hint, plus, tap, spoken,
    };
};
