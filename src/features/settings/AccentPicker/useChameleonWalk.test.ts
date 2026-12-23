import { act, renderHook } from '@testing-library/react-native';
import { playSound } from '@core/sound';
import { nextSkin, useChameleonWalk } from './useChameleonWalk';

jest.mock('@core/sound', () => ({ ...jest.requireActual<object>('@core/sound'), playSound: jest.fn(), playChoice: jest.fn() }));

describe('the tongue (#450)', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    // Frame by frame, since one `act` shows only its last state.
    const wait = async (frames: number): Promise<void> => {
        for (let frame = 0; frame < frames; frame++) await act(async () => { jest.advanceTimersByTime(17); });
    };

    it('is heard once as it catches a new colour, and not as the page opens', async () => {
        const { rerender } = renderHook(({ x, picked }: { x: number; picked: string }) => useChameleonWalk(x, picked), { initialProps: { x: 60, picked: '#ff0000' } });
        await wait(60);
        expect(playSound).not.toHaveBeenCalled();
        rerender({ x: 250, picked: '#0000ff' });
        await wait(400);
        expect(playSound).toHaveBeenCalledTimes(1);
        expect(playSound).toHaveBeenCalledWith('catch');
    });
});

describe('nextSkin', () => {
    it('keeps the skin while the tongue has not caught the colour', () => {
        expect(nextSkin('#ff0000', '#0000ff', 0.5, 0.016)).toBe('#ff0000');
    });

    it('blends towards the colour while the tongue holds it, and lands on it exactly', () => {
        let skin = '#ff0000';
        const seen: string[] = [];
        for (let frame = 0; frame < 120; frame++) {
            skin = nextSkin(skin, '#0000ff', 1, 0.016);
            seen.push(skin);
        }
        expect(seen[0]).not.toBe('#ff0000');
        expect(seen[0]).not.toBe('#0000ff');
        expect(skin).toBe('#0000ff');
    });

    it('does not change in a moment without time', () => {
        expect(nextSkin('#ff0000', '#0000ff', 1, 0)).toBe('#ff0000');
    });
});
