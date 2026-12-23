import { act, renderHook } from '@testing-library/react-native';
import { LICK_REST_MS } from './lickOdds';
import { endLick } from './lickStore';
import { useLickTrigger } from './useLickTrigger';

let mockReducedMotion = false;
jest.mock('@shared/useReducedMotion', () => ({ useReducedMotion: () => mockReducedMotion }));

const MOST_PATS = 8;
const PAUSE_MS = 1500;

describe('useLickTrigger', () => {
    beforeEach(() => {
        mockReducedMotion = false;
        jest.useFakeTimers();
    });
    afterEach(() => {
        act(() => endLick());
        jest.useRealTimers();
    });
    const start = () => renderHook(() => useLickTrigger((found) => found({ feet: { x: 100, y: 300 }, unit: 1 })));
    type Hook = ReturnType<typeof start>['result'];
    const pat = (hook: Hook, times: number): void => {
        for (let count = 0; count < times; count++) {
            act(() => hook.current.onPat());
            act(() => hook.current.onPatEnd());
        }
    };
    const wait = (ms: number): void => act(() => { jest.advanceTimersByTime(ms); });

    it('licks after a few pats, once the finger has been gone for a moment', () => {
        const { result } = start();
        pat(result, 4);
        wait(PAUSE_MS);
        expect(result.current.isLicking).toBe(false);
        pat(result, MOST_PATS - 4);
        expect(result.current.isLicking).toBe(false);
        wait(PAUSE_MS);
        expect(result.current.isLicking).toBe(true);
    });

    it('does not start while the finger is on it', () => {
        const { result } = start();
        pat(result, MOST_PATS);
        act(() => result.current.onPat());
        wait(3 * PAUSE_MS);
        expect(result.current.isLicking).toBe(false);
    });

    it('rests afterwards', () => {
        const { result } = start();
        pat(result, MOST_PATS);
        wait(PAUSE_MS);
        act(() => endLick());
        pat(result, 2 * MOST_PATS);
        wait(PAUSE_MS);
        expect(result.current.isLicking).toBe(false);
        wait(LICK_REST_MS);
        pat(result, MOST_PATS);
        wait(PAUSE_MS);
        expect(result.current.isLicking).toBe(true);
    });

    it('leaves nothing behind when the page is left', () => {
        const { result, unmount } = start();
        pat(result, MOST_PATS);
        unmount();
        expect(jest.getTimerCount()).toBe(0);
    });

    it('never licks with less motion asked for', () => {
        mockReducedMotion = true;
        const { result } = start();
        pat(result, 3 * MOST_PATS);
        wait(PAUSE_MS);
        expect(result.current.isLicking).toBe(false);
    });
});
