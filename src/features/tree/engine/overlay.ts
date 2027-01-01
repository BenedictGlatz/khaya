// The texts and the water drop over the scene.
import type { TreeStageName } from '@core/tree';
import { stageAt, stageName } from '@core/tree';
import type { SceneHost } from './host';
import { clamp, easeOut, mix, part, smooth } from './maths';

/** The scene's texts in the app's language. */
export interface SceneTexts {
    /** "Moon tree, sapling". */
    name: string;
    heading: (stage: TreeStageName) => string;
    /** A height: "12.00 m". */
    height: (heightCm: number) => string;
    /** How much the tree grew today. */
    today: (grownCm: number) => string;
    /** How much it just grew: "+50 cm". */
    growth: (grownCm: number) => string;
    points: (points: number) => string;
    hint: string;
    /** The tap area, for screen readers. */
    tapLabel: (points: number) => string;
    stage: (stage: TreeStageName) => string;
    stageSentence: (stage: TreeStageName) => string;
    /** Said after watering. */
    nowHigh: (heightCm: number) => string;
}

/** What the scene shows. */
export interface TreeState {
    /** The tree's height in centimetres. */
    heightCm: number;
    /** How much of it grew today. */
    todayCm: number;
    /** Points not poured yet. */
    waitingPoints: number;
}

/** The texts and the drop over the scene. */
export interface Overlay {
    /** Shows a state at rest. */
    show: (state: TreeState) => void;
    /** Counts the height up from one state to another; 1 is the end. */
    countUp: (from: TreeState, to: TreeState, share: number) => void;
    /** Takes the water out of the drop, but for what goes on waiting, and gets the text of the growth ready. */
    pour: (grownCm: number, leftPoints: number) => void;
    /** Lets the growth appear and go, between two moments. */
    showGrowth: (time: number, from: number, to: number) => void;
    hideGrowth: () => void;
    /** Shows or hides the header and the drop; the title of a new stage takes their place. */
    showHeader: (isShown: boolean) => void;
    setTitle: (stage: number) => void;
    /** Lets the title appear. */
    showTitle: (share: number) => void;
    /** Takes the title away, slowly or at once. */
    hideTitle: (isSlow: boolean) => void;
    setHintOpacity: (opacity: number | null) => void;
    say: (text: string) => void;
}

const FULL_DROP = 100;
const EMPTY_LEVEL = 126;
const GLEAM_FROM_POINTS = 45;
const TITLE_FADE_MS = 300;

/**
 * Fills the scene's texts.
 * @param host - The scene's elements
 * @param texts - The texts
 * @param isCalm - Whether the device asks for less motion
 * @returns What the animations need of them
 */
export const createOverlay = (host: SceneHost, texts: SceneTexts, isCalm: () => boolean): Overlay => {
    host.hint.textContent = texts.hint;
    const showLevel = (points: number): void => {
        const down = points <= 0 ? EMPTY_LEVEL : mix(100, 8, clamp(points / FULL_DROP) ** 0.85);
        host.level.style.transform = `translateY(${down}px)`;
        host.gleam.style.opacity = points >= GLEAM_FROM_POINTS ? '.7' : '0';
    };
    const showHeights = (heightCm: number, todayCm: number): void => {
        host.name.textContent = texts.heading(stageName(stageAt(heightCm)));
        host.metres.textContent = texts.height(heightCm);
        host.today.textContent = todayCm >= 1 ? texts.today(todayCm) : '';
    };
    const showHeader = (isShown: boolean): void => {
        host.header.classList.toggle('tree-gone', !isShown);
        host.supply.classList.toggle('tree-gone', !isShown);
    };
    return {
        show: ({ heightCm, todayCm, waitingPoints }) => {
            showHeights(heightCm, todayCm);
            showLevel(waitingPoints);
            host.count.textContent = waitingPoints ? texts.points(waitingPoints) : '';
            host.supply.classList.toggle('tree-waiting', waitingPoints > 0);
            host.hint.classList.toggle('tree-gone', !waitingPoints);
            host.tap.setAttribute('aria-label', texts.tapLabel(waitingPoints));
        },
        countUp: (from, to, share) => {
            const eased = share >= 1 ? 1 : easeOut(share);
            showHeights(mix(from.heightCm, to.heightCm, eased), mix(from.todayCm, to.todayCm, eased));
        },
        pour: (grownCm, leftPoints) => {
            host.plus.textContent = texts.growth(grownCm);
            showLevel(leftPoints);
            host.count.textContent = leftPoints ? texts.points(leftPoints) : '';
            host.supply.classList.remove('tree-waiting');
        },
        showGrowth: (time, from, to) => {
            const comes = part(time, from, from + 0.3);
            host.plus.style.opacity = String(smooth(comes) * (1 - smooth(part(time, to - 0.35, to))));
            host.plus.style.transform = isCalm() ? '' : `translateY(${mix(14, 0, easeOut(comes))}px) scale(${mix(0.9, 1, easeOut(comes))})`;
        },
        hideGrowth: () => { host.plus.style.opacity = '0'; },
        showHeader,
        setTitle: (stage) => {
            host.titleName.textContent = texts.stage(stageName(stage));
            host.titleSentence.textContent = texts.stageSentence(stageName(stage));
        },
        showTitle: (share) => {
            host.title.style.opacity = String(smooth(share));
            host.title.style.transform = isCalm() || share >= 1 ? '' : `translateY(${mix(12, 0, easeOut(share))}px)`;
        },
        hideTitle: (isSlow) => {
            if (isSlow) host.title.animate([{ opacity: 1 }, { opacity: 0 }], TITLE_FADE_MS);
            host.title.style.opacity = '0';
            showHeader(true);
        },
        setHintOpacity: (opacity) => { host.hint.style.opacity = opacity === null ? '' : String(opacity); },
        say: (text) => { host.spoken.textContent = text; },
    };
};
