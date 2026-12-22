import React from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { act, render } from '@testing-library/react-native';
import WaterDrop from './WaterDrop';
import WebWaterDrop from './WaterDrop.web';
import { levelY } from './dropShape';

type Node = ReturnType<typeof render>['UNSAFE_root'];

const DROP_PROPS = { color: '#B5E550', background: '#1F1D1A', width: 100 };

// The parts are asked by the props the drawing gives them, as the svg mock replaces the test ids.
// A part counts once, at its outermost node with that id.
const parts = (root: Node, id: string): Node[] =>
    root.findAll((node: Node) => node.props.testID === id || node.props['data-testid'] === id, { deep: false });
const movements = (root: Node): Node[] => root.findAll((node: Node) => ['animate', 'animateTransform'].includes(String(node.type)));

const renderDrop = async (Drop: typeof WaterDrop, fill: number) => {
    const screen = render(<Drop fill={fill} {...DROP_PROPS} />);
    // Lets the question for less motion be answered.
    await act(async () => { await jest.advanceTimersByTimeAsync(0); });
    return screen;
};

const askForLessMotion = (asked: boolean): void => { jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(asked); };

beforeEach(() => {
    jest.useFakeTimers();
    askForLessMotion(false);
});
afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

describe.each([['iOS and Android', WaterDrop], ['web', WebWaterDrop]])('WaterDrop (%s)', (_platform, Drop) => {
    it('has its eyes open and no sparkles below the goal', async () => {
        const { UNSAFE_root } = await renderDrop(Drop, 0.5);
        expect(parts(UNSAFE_root, 'water-smile')).toHaveLength(0);
        expect(parts(UNSAFE_root, 'water-sparkle')).toHaveLength(0);
    });

    it('smiles with five sparkles at the goal, and looks as before when a glass is taken back', async () => {
        const { UNSAFE_root, rerender } = await renderDrop(Drop, 1);
        expect(parts(UNSAFE_root, 'water-smile')).toHaveLength(1);
        expect(parts(UNSAFE_root, 'water-sparkle')).toHaveLength(5);
        rerender(<Drop fill={0.9} {...DROP_PROPS} />);
        expect(parts(UNSAFE_root, 'water-smile')).toHaveLength(0);
        expect(parts(UNSAFE_root, 'water-sparkle')).toHaveLength(0);
    });

    it('keeps still with two sparkles beside it when less motion is asked for', async () => {
        askForLessMotion(true);
        const { UNSAFE_root, rerender } = await renderDrop(Drop, 0.9);
        const timing = jest.spyOn(Animated, 'timing');
        rerender(<Drop fill={1} {...DROP_PROPS} />);
        expect(parts(UNSAFE_root, 'water-smile')).toHaveLength(1);
        expect(parts(UNSAFE_root, 'water-sparkle')).toHaveLength(2);
        expect(movements(UNSAFE_root)).toHaveLength(0);
        expect(timing).not.toHaveBeenCalled();
    });
});

describe('a run up to the goal (iOS and Android, #388)', () => {
    it('moves the water once, over the whole run, and wobbles and smiles once it has arrived', async () => {
        const { UNSAFE_root, rerender } = await renderDrop(WaterDrop, 0);
        const timing = jest.spyOn(Animated, 'timing');
        const durations = () => timing.mock.calls.map(([, config]) => config.duration).filter((duration) => duration === 880 || duration === 350 || duration === 900);
        const run = { fill: 1, durationMs: 880 };
        for (const fill of [0, 0.25, 0.5, 0.75]) rerender(<WaterDrop fill={fill} run={run} {...DROP_PROPS} />);
        expect(durations()).toEqual([880]);
        expect(parts(UNSAFE_root, 'water-smile')).toHaveLength(0);
        rerender(<WaterDrop fill={1} run={null} {...DROP_PROPS} />);
        expect(durations()).toEqual([880, 900]);
        expect(parts(UNSAFE_root, 'water-smile')).toHaveLength(1);
    });
});

describe('a run (web, #388)', () => {
    it('sends the water straight to the end of the run and takes the whole run for it', async () => {
        const { UNSAFE_root, rerender } = await renderDrop(WebWaterDrop, 0);
        const level = () => parts(UNSAFE_root, 'water-level')[0]?.props.style;
        rerender(<WebWaterDrop fill={0.25} run={{ fill: 1, durationMs: 880 }} {...DROP_PROPS} />);
        expect(level()).toEqual({ transform: `translateY(${levelY(1)}px)`, transition: 'transform 880ms ease-out' });
        rerender(<WebWaterDrop fill={1} run={null} {...DROP_PROPS} />);
        expect(level()).toEqual({ transform: `translateY(${levelY(1)}px)`, transition: 'transform 350ms ease-out' });
    });
});

// How long its looks at moving water take: after a glass, and over a run of 880 ms.
const GLASS_LOOK_MS = 1500;
const RUN_LOOK_MS = 1380;
const isLook = (duration: unknown): boolean => duration === GLASS_LOOK_MS || duration === RUN_LOOK_MS;

describe('its look at the water (iOS and Android)', () => {
    const looks = (timing: jest.SpyInstance): number[] => timing.mock.calls.map(([, config]) => config.duration).filter(isLook);

    it('comes with a glass more, not with one taken back', async () => {
        const { rerender } = await renderDrop(WaterDrop, 0.5);
        const timing = jest.spyOn(Animated, 'timing');
        rerender(<WaterDrop fill={0.25} {...DROP_PROPS} />);
        expect(looks(timing)).toEqual([]);
        rerender(<WaterDrop fill={0.5} {...DROP_PROPS} />);
        expect(looks(timing)).toEqual([GLASS_LOOK_MS]);
    });

    it('goes once over a whole run, not with every glass on the way', async () => {
        const { rerender } = await renderDrop(WaterDrop, 0.75);
        const timing = jest.spyOn(Animated, 'timing');
        for (const fill of [0.75, 0.5, 0.25]) rerender(<WaterDrop fill={fill} run={{ fill: 0, durationMs: 880 }} {...DROP_PROPS} />);
        rerender(<WaterDrop fill={0} run={null} {...DROP_PROPS} />);
        expect(looks(timing)).toEqual([RUN_LOOK_MS]);
    });
});

describe('its look at the water (web)', () => {
    // The drawing's nodes, whose animate() the browser would run; only the pupils' group is a "g" with a ref.
    const renderWebDrop = async (fill: number) => {
        const moves: { frames: Keyframe[]; duration: number }[] = [];
        const createNodeMock = ({ type }: React.ReactElement) => ({
            animate: (frames: Keyframe[], { duration }: { duration: number }) => { if (type === 'g') moves.push({ frames, duration }); },
            querySelectorAll: () => [],
        });
        const screen = render(<WebWaterDrop fill={fill} {...DROP_PROPS} />, { createNodeMock });
        await act(async () => { await jest.advanceTimersByTimeAsync(0); });
        return { ...screen, moves };
    };

    it('comes with a glass more, not with one taken back', async () => {
        const { rerender, moves } = await renderWebDrop(0.5);
        rerender(<WebWaterDrop fill={0.25} {...DROP_PROPS} />);
        expect(moves).toHaveLength(0);
        rerender(<WebWaterDrop fill={0.5} {...DROP_PROPS} />);
        expect(moves.map(({ duration }) => duration)).toEqual([GLASS_LOOK_MS]);
    });

    it('goes once over a whole run, from the level at its start to the one at its end', async () => {
        const { rerender, moves } = await renderWebDrop(0.9);
        for (const fill of [0.9, 0.6, 0.3]) rerender(<WebWaterDrop fill={fill} run={{ fill: 0, durationMs: 880 }} {...DROP_PROPS} />);
        rerender(<WebWaterDrop fill={0} run={null} {...DROP_PROPS} />);
        expect(moves.map(({ duration }) => duration)).toEqual([RUN_LOOK_MS]);
        expect(moves[0]?.frames[1]?.transform).toBe('translate(0.00px, -4.60px)');
        expect(moves[0]?.frames[2]?.transform).toBe('translate(0.00px, 4.60px)');
    });

    it('stays away when less motion is asked for', async () => {
        askForLessMotion(true);
        const { UNSAFE_root, rerender, moves } = await renderWebDrop(0.25);
        rerender(<WebWaterDrop fill={0.5} {...DROP_PROPS} />);
        rerender(<WebWaterDrop fill={0.5} run={{ fill: 0, durationMs: 880 }} {...DROP_PROPS} />);
        expect(moves).toHaveLength(0);
        expect(movements(UNSAFE_root)).toHaveLength(0);
    });
});

describe('the wobble (iOS and Android)', () => {
    it('comes with a glass more, not with one taken back', async () => {
        const { rerender } = await renderDrop(WaterDrop, 0.5);
        const timing = jest.spyOn(Animated, 'timing');
        const wobbles = () => timing.mock.calls.filter(([, config]) => config.duration === 900).length;
        rerender(<WaterDrop fill={0.25} {...DROP_PROPS} />);
        expect(wobbles()).toBe(0);
        rerender(<WaterDrop fill={0.5} {...DROP_PROPS} />);
        expect(wobbles()).toBe(1);
    });
});
