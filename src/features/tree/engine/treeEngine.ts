// One tree in the page: it shows a height, takes the taps, and plays what they set off. Everything
// is drawn straight into the page; React only hands in the state (TreeScene.web.tsx).
import type { TreeSeed } from '@core/tree';
import { LAST_STAGE, cmFromPoints, stageAt, stageName } from '@core/tree';
import type { StageData, TreeData } from '../data/treeData.types';
import { createClock } from './clock';
import type { TreeFields } from './contour';
import { readFields } from './contour';
import { buildHost } from './host';
import type { SceneFrame, StageSize } from './layout';
import { liftOfStage, placeStage, sizeAtHeight, stageSizes } from './layout';
import { part } from './maths';
import type { SceneTexts, TreeState } from './overlay';
import { createOverlay } from './overlay';
import { createPointMorph } from './pointMorph';
import type { Sight } from './sight';
import { watchSight } from './sight';
import { MORPH_PLANS } from './skeleton/morphPlans';
import { createSkeletonMorph } from './skeleton/skeletonMorph';
import type { StageChange } from './stageChange';
import { calmChange, outlineChange, placeLight } from './stageChange';
import { buildStageView, setOpacity, showGlow, showRings, showSize } from './stageView';
import type { StageView } from './stageView';
import { listenForTaps } from './taps';
import { transformationAnimation } from './transformation';
import type { PictureUrl } from './treePictures';
import { createPictures } from './treePictures';
import { pourWater } from './water';
import type { Animation, Watering } from './watering';
import { calmWateringAnimation, swayAnimation, wateringAnimation } from './watering';

/** What a scene is made with. */
export interface TreeEngineOptions {
    seed: TreeSeed;
    data: TreeData;
    fileUrl: PictureUrl;
    texts: SceneTexts;
    state: TreeState;
    isCalm: boolean;
    /** The height the user has seen; the tree starts there and grows to the state's by itself. */
    shownCm: number;
    /** Kept free at the bottom for what lies over the scene, the safe area included; without it only the safe area is. */
    bottomSpace?: number;
    /** Where the texts at the top begin from the left, when something stands before them. */
    headerLeft?: number;
    /** Kept free at the right of the hint at the bottom. */
    hintRight?: number;
    /** Whether the scene is a card in a page: no safe area to keep free, and the smaller texts. */
    isCard?: boolean;
    /** Whether the page that holds the scene is not the shown one: everything stands still until it is. */
    isResting?: boolean;
    /** The waiting points were poured; whoever owns the state stores that now. */
    onWater: (points: number) => void;
    /** The tree stands on the screen at this height, everything before it was seen. */
    onShown: (heightCm: number) => void;
}

/** A tree in the page. */
export interface TreeEngine {
    /**
     * Shows another state; while something plays, as soon as it is over. A tree higher than `shownCm`
     * grows there by itself, any other change is shown at once.
     */
    setState: (state: TreeState, shownCm: number) => void;
    setCalm: (isCalm: boolean) => void;
    setResting: (isResting: boolean) => void;
    /** A tap: pours the waiting points, sways when there are none, or skips what is playing. */
    tap: () => void;
    destroy: () => void;
}

// A second tap right after the first is a double tap, not the wish to skip.
const SKIP_AFTER_MS = 380;
const TITLE_STAYS_MS = 2400;
// Growth the user has not seen yet waits until the page has come to rest.
const GROWS_BY_ITSELF_AFTER_MS = 1100;
const LOW_SCENE = 580;
// The tree's other pictures are fetched once the first ones are surely there.
const KEEP_ALL_AFTER_MS = 4000;
// Plane and rocket stay this far below the top of the water drop.
const DROP_HEIGHT = 96;

// The state as it was when the tree had only the height the user has seen.
const seenPart = (state: TreeState, shownCm: number): TreeState => {
    const unseenCm = Math.max(0, state.heightCm - shownCm);
    return { ...state, heightCm: state.heightCm - unseenCm, todayCm: Math.max(0, state.todayCm - unseenCm) };
};
const isSame = (a: TreeState, b: TreeState): boolean => a.heightCm === b.heightCm && a.todayCm === b.todayCm && a.waitingPoints === b.waitingPoints;

/**
 * Puts a tree into an element of the page.
 * @param container - The element; the scene fills it
 * @param options - The tree, its texts and its state
 * @returns The tree
 */
export const createTreeEngine = (container: HTMLElement, options: TreeEngineOptions): TreeEngine => {
    const { seed, data, texts, onWater, onShown, bottomSpace = 0, headerLeft, hintRight, isCard } = options;
    let { isCalm, isResting = false } = options;
    let sight: Sight = { isInSight: true, isWellSeen: false };
    // What is on the screen, and what it is to become.
    let state = seenPart(options.state, options.shownCm);
    let wanted = options.state;
    let seenCm = options.shownCm;
    let growTimer: ReturnType<typeof setTimeout> | undefined;
    let titleTimer: ReturnType<typeof setTimeout> | undefined;
    let isTitleShown = false;
    let shown: StageView | null = null;
    let sceneSize = '';

    const host = buildHost(container, seed, { bottomSpace, headerLeft, hintRight, isCard });
    const overlay = createOverlay(host, texts, () => isCalm);
    const pictures = createPictures(data, options.fileUrl);
    const clock = createClock();
    const fields = new Map<number, TreeFields>();
    const sizesOfScene = new Map<string, StageSize[]>();

    const stageData = (stage: number): StageData => {
        const found = data.stages[stage];
        if (!found) throw new Error(`The ${seed} tree has no stage ${stage}`);
        return found;
    };
    const fieldsOf = (stage: number): TreeFields => {
        const known = fields.get(stage) ?? readFields(stageData(stage), stage);
        fields.set(stage, known);
        return known;
    };
    const frame = (): SceneFrame => ({ width: host.root.clientWidth, height: host.root.clientHeight - bottomSpace, headerTop: parseFloat(getComputedStyle(host.header).top) });
    const sizes = (): StageSize[] => {
        const key = `${host.root.clientWidth}x${host.root.clientHeight}`;
        const known = sizesOfScene.get(key) ?? stageSizes(data.stages, frame());
        sizesOfScene.set(key, known);
        return known;
    };
    const sizeOf = (heightCm: number): number => sizeAtHeight(heightCm, sizes());
    const buildStage = (stage: number, back: HTMLElement, front: HTMLElement): StageView => {
        const own = stageData(stage);
        const room = frame();
        const placement = placeStage(own, room);
        placement.y -= liftOfStage(own, stage, placement.scale, sizes());
        return buildStageView({
            seed, stage, data: own, fields: fieldsOf(stage), width: room.width, height: host.root.clientHeight, placement, urlOf: pictures.urlOf, dropBottom: host.supply.offsetTop + DROP_HEIGHT,
        }, back, front);
    };

    // At rest: exactly the scene that belongs to the state.
    const rest = (): void => {
        host.root.classList.toggle('tree-low', host.root.clientHeight - bottomSpace < LOW_SCENE);
        for (const layer of [host.back, host.nextBack, host.front, host.nextFront, host.gesture, host.wet, host.water]) layer.replaceChildren();
        setOpacity(host.cover, 0);
        overlay.hideGrowth();
        const stage = stageAt(state.heightCm);
        shown = buildStage(stage, host.back, host.front);
        showSize(shown, sizeOf(state.heightCm));
        void pictures.prepare(stage);
        if (stage < LAST_STAGE) void pictures.prepare(stage + 1);
    };
    const showState = (): void => {
        rest();
        overlay.show(state);
    };
    const hasUnseenGrowth = (): boolean => wanted.heightCm > Math.max(state.heightCm, seenCm);
    // Comes to what is wanted once nothing plays: growth the user has not seen plays by itself, after
    // the page has come to rest. A tap before that pours the waiting points along with it.
    const settle = (): void => {
        clearTimeout(growTimer);
        if (hasUnseenGrowth()) {
            // Nothing grows unseen: out of sight it waits until the tree is looked at (`look`).
            if (sight.isWellSeen && !isResting) growTimer = setTimeout(() => grow(wanted), GROWS_BY_ITSELF_AFTER_MS);
            return;
        }
        if (!isSame(wanted, state)) {
            const isSameTree = wanted.heightCm === state.heightCm;
            state = wanted;
            if (!isSameTree) {
                hideTitle(false);
                rest();
            }
            overlay.show(state);
        }
        seenCm = state.heightCm;
        onShown(state.heightCm);
    };

    const play = ({ duration, draw }: Animation, onEnd: () => void): void => {
        clock.play(duration, (time) => {
            draw(time);
            overlay.setHintOpacity(1 - part(time, 0, 0.18));
        }, () => {
            onEnd();
            overlay.setHintOpacity(null);
            overlay.show(state);
            settle();
        });
    };
    const hideTitle = (isSlow: boolean): void => {
        clearTimeout(titleTimer);
        if (!isTitleShown) return;
        isTitleShown = false;
        overlay.hideTitle(isSlow);
    };

    const sway = (view: StageView): void => {
        if (isCalm) return;
        const size = sizeOf(state.heightCm);
        host.supply.classList.remove('tree-waiting');
        play(swayAnimation(view, size), () => showSize(view, size));
    };
    const waterWithinStage = (view: StageView, points: number, from: TreeState): void => {
        const watering: Watering = {
            view, points, from: sizeOf(from.heightCm), to: sizeOf(state.heightCm),
            countUp: (share) => overlay.countUp(from, state, share), showGrowth: overlay.showGrowth,
        };
        play(isCalm ? calmWateringAnimation(watering) : wateringAnimation(watering, pourWater(host, view, points)), () => {
            showSize(view, watering.to);
            showGlow(view, []);
            showRings(view, 0);
            host.water.replaceChildren();
            host.wet.replaceChildren();
            overlay.hideGrowth();
        });
    };
    const changeAnimation = (change: StageChange): Animation => {
        const { old, next } = change;
        // The large changes know only the way to the very next stage.
        if (old.stage === next.stage - 1) {
            const plan = MORPH_PLANS[seed][next.stage];
            const before = data.skeletons[old.stage];
            const after = data.skeletons[next.stage];
            if (plan && before && after) return transformationAnimation(change, createSkeletonMorph(change, before, after, plan));
            const shapes = data.morphs[next.stage];
            if (shapes) return transformationAnimation(change, createPointMorph(change, shapes));
        }
        return outlineChange(change);
    };
    const changeStage = (old: StageView, points: number, from: TreeState, stage: number): void => {
        const nextSize = sizeOf(state.heightCm);
        void pictures.prepare(stage);
        overlay.setTitle(stage);
        overlay.showHeader(false);
        isTitleShown = true;
        const next = buildStage(stage, host.nextBack, host.nextFront);
        setOpacity(next.back, 0);
        setOpacity(next.front, 0);
        showSize(next, nextSize);
        placeLight(next, nextSize);
        const change = {
            host, old, next, oldSize: sizeOf(from.heightCm), nextSize,
            showTitle: (time: number, start: number) => overlay.showTitle(part(time, start, start + 0.5)), showGrowth: overlay.showGrowth,
        };
        play(isCalm ? calmChange(change) : changeAnimation({ ...change, water: pourWater(host, old, points) }), () => {
            overlay.showTitle(1);
            rest();
            titleTimer = setTimeout(() => hideTitle(true), TITLE_STAYS_MS);
        });
    };

    const tap = (): void => {
        if (clock.isPlaying()) {
            if (clock.elapsed() > SKIP_AFTER_MS) clock.finish();
            return;
        }
        const points = wanted.waitingPoints;
        const grownCm = cmFromPoints(points);
        if (points) wanted = { heightCm: wanted.heightCm + grownCm, todayCm: wanted.todayCm + grownCm, waitingPoints: 0 };
        if (wanted.heightCm > state.heightCm) grow(wanted);
        else if (shown) sway(shown);
        if (points) onWater(points);
    };
    // From what is on the screen to another state, within the stage or through a change of it.
    const grow = (to: TreeState): void => {
        clearTimeout(growTimer);
        if (!shown || clock.isPlaying()) return;
        const from = state;
        const grownCm = to.heightCm - from.heightCm;
        // A centimetre is a point: the water is as much as the tree grows.
        const points = grownCm;
        state = to;
        const stage = stageAt(state.heightCm);
        const isChange = stage > stageAt(from.heightCm);
        hideTitle(true);
        overlay.pour(grownCm, to.waitingPoints);
        if (isChange) changeStage(shown, points, from, stage);
        else waterWithinStage(shown, points, from);
        const news = isChange ? `${texts.stage(stageName(stage))}. ${texts.stageSentence(stageName(stage))}` : texts.nowHigh(state.heightCm);
        overlay.say(`${texts.growth(grownCm)}. ${news}`);
    };

    // The user looks at the tree or away from it. Away, everything stands still; what was playing goes on afterwards.
    const look = (): void => {
        const isStill = isResting || !sight.isInSight;
        clock.setPaused(isStill);
        host.root.classList.toggle('tree-resting', isStill);
        if (isStill) clearTimeout(growTimer);
        else if (shown && !clock.isPlaying() && hasUnseenGrowth()) settle();
    };
    const resized = new ResizeObserver(() => {
        const size = `${host.root.clientWidth}x${host.root.clientHeight}`;
        // Nothing to draw while the page holding the scene is hidden.
        if (size === sceneSize || !host.root.clientWidth || !host.root.clientHeight) return;
        sceneSize = size;
        const isFirst = !shown;
        clock.finish();
        showState();
        if (isFirst) settle();
    });
    host.root.classList.toggle('tree-calm', isCalm);
    listenForTaps(host.tap, tap);
    resized.observe(host.root);
    look();
    const stopWatching = watchSight(host.root, (latest) => {
        sight = latest;
        look();
    });
    const keepTimer = setTimeout(() => void pictures.keepAll(), KEEP_ALL_AFTER_MS);

    return {
        setState: (next, shownCm) => {
            wanted = next;
            seenCm = Math.max(seenCm, shownCm);
            if (shown && !clock.isPlaying()) settle();
        },
        setCalm: (calm) => {
            isCalm = calm;
            host.root.classList.toggle('tree-calm', calm);
        },
        setResting: (resting) => {
            isResting = resting;
            look();
        },
        tap,
        destroy: () => {
            clock.stop();
            clearTimeout(titleTimer);
            clearTimeout(growTimer);
            clearTimeout(keepTimer);
            resized.disconnect();
            stopWatching();
            host.root.remove();
        },
    };
};
