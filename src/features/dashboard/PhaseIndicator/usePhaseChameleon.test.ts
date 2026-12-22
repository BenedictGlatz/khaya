import { act, renderHook } from '@testing-library/react-native';
import { IDLE_ACTS } from './chameleonIdle';
import { usePhaseChameleon } from './usePhaseChameleon';

let mockReducedMotion = false;
jest.mock('@shared/useReducedMotion', () => ({ useReducedMotion: () => mockReducedMotion }));

// It stands still this long at first, and never longer than this between two movements.
const FIRST_PAUSE_MS = 1600;
const LONGEST_PAUSE_MS = 6400;
const LONGEST_ACT_MS = 3200;
const STEP_MS = 50;

describe('usePhaseChameleon', () => {
    beforeEach(() => {
        mockReducedMotion = false;
        jest.useFakeTimers();
    });
    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    const wait = (ms: number): void => act(() => { jest.advanceTimersByTime(ms); });

    it('moves by itself after the first pause, then stands still without drawing a frame', () => {
        const { result } = renderHook(() => usePhaseChameleon());
        wait(FIRST_PAUSE_MS - STEP_MS);
        expect(result.current.idle).toBeNull();
        wait(2 * STEP_MS);
        expect(result.current.idle?.act).toBe(IDLE_ACTS[0]);
        wait(LONGEST_ACT_MS);
        expect(result.current.idle).toBeNull();

        const frames = jest.spyOn(global, 'requestAnimationFrame');
        wait(2500);
        expect(result.current.idle).toBeNull();
        expect(frames).not.toHaveBeenCalled();
    });

    it('does all of its movements, one after the other', () => {
        const { result } = renderHook(() => usePhaseChameleon());
        const seen: string[] = [];
        for (let waited = 0; waited < IDLE_ACTS.length * (LONGEST_PAUSE_MS + LONGEST_ACT_MS); waited += STEP_MS) {
            wait(STEP_MS);
            const doing = result.current.idle?.act;
            if (doing && seen.at(-1) !== doing) seen.push(doing);
        }
        expect(seen.slice(0, IDLE_ACTS.length)).toEqual([...IDLE_ACTS]);
    });

    it('begins nothing new while it is stroked, and goes on afterwards', () => {
        const { result } = renderHook(() => usePhaseChameleon());
        act(() => result.current.onPressIn());
        for (let waited = 0; waited < 2 * LONGEST_PAUSE_MS; waited += STEP_MS) {
            wait(STEP_MS);
            expect(result.current.idle).toBeNull();
        }
        expect(result.current.pet.joy).toBeGreaterThan(0.9);

        act(() => result.current.onPressOut());
        let hasMoved = false;
        for (let waited = 0; waited < 2 * LONGEST_PAUSE_MS; waited += STEP_MS) {
            wait(STEP_MS);
            hasMoved = hasMoved || result.current.idle !== null;
        }
        expect(hasMoved).toBe(true);
    });

    it.each([['while it stands still', 0], ['in the middle of a movement', FIRST_PAUSE_MS + 500]])('leaves no timer and no frame behind when the page is left %s', (_when, after) => {
        const { unmount } = renderHook(() => usePhaseChameleon());
        wait(after);
        expect(jest.getTimerCount()).toBeGreaterThan(0);
        unmount();
        expect(jest.getTimerCount()).toBe(0);
    });

    it('does nothing by itself with less motion asked for', () => {
        mockReducedMotion = true;
        const { result } = renderHook(() => usePhaseChameleon());
        expect(jest.getTimerCount()).toBe(0);
        wait(LONGEST_PAUSE_MS);
        expect(result.current.idle).toBeNull();
        expect(result.current.isBlinking).toBe(false);
    });
});
