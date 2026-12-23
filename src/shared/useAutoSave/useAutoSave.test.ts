import { act, renderHook } from '@testing-library/react-native';
import { AUTO_SAVE_DELAY_MS } from '@core/constants';
import { onClosingSave } from './closingSaves';
import { useAutoSave } from './useAutoSave';

interface Form { subject: string | null; value: string | null; save: jest.Mock }

const open = (first: Form) => renderHook(({ subject, value, save }: Form) => useAutoSave(subject, value, save), { initialProps: first });
const wait = (ms = AUTO_SAVE_DELAY_MS): Promise<void> => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

describe('useAutoSave', () => {
    beforeEach(() => { jest.useFakeTimers(); });
    afterEach(() => { jest.useRealTimers(); });

    it('saves once, a moment after the last change, and not what the form opened with', async () => {
        const save = jest.fn();
        const { rerender } = open({ subject: 'a', value: 'one', save });
        await wait();
        expect(save).not.toHaveBeenCalled();
        rerender({ subject: 'a', value: 'two', save });
        await wait(AUTO_SAVE_DELAY_MS / 2);
        rerender({ subject: 'a', value: 'three', save });
        await wait();
        expect(save.mock.calls).toEqual([['three']]);
    });

    it('saves at once when the form closes or shows another item, with the save of that item', async () => {
        const saveA = jest.fn();
        const saveB = jest.fn();
        const { rerender, unmount } = open({ subject: 'a', value: 'one', save: saveA });
        rerender({ subject: 'a', value: 'two', save: saveA });
        rerender({ subject: 'b', value: 'other', save: saveB });
        await wait(0);
        expect(saveA.mock.calls).toEqual([['two']]);
        rerender({ subject: 'b', value: 'changed', save: saveB });
        const told = jest.fn();
        const stop = onClosingSave(told);
        unmount();
        expect(told).not.toHaveBeenCalled();
        await wait(0);
        expect(told).toHaveBeenCalledTimes(1);
        stop();
        expect(saveB.mock.calls).toEqual([['changed']]);
    });

    it('keeps the last saved state while something is missing, and saves nothing new', async () => {
        const save = jest.fn();
        const { rerender } = open({ subject: 'a', value: 'Oats', save });
        rerender({ subject: 'a', value: 'O', save });
        rerender({ subject: 'a', value: null, save });
        await wait();
        rerender({ subject: 'a', value: 'Oats', save });
        await wait();
        rerender({ subject: null, value: 'draft', save });
        rerender({ subject: null, value: 'drafts', save });
        await wait();
        expect(save).not.toHaveBeenCalled();
    });

    it('waits for a slow save before the next one', async () => {
        let finish = (): void => undefined;
        const save = jest.fn((value: string) => (value === 'two' ? new Promise<void>(resolve => { finish = resolve; }) : undefined));
        const { rerender } = open({ subject: 'a', value: 'one', save });
        rerender({ subject: 'a', value: 'two', save });
        await wait();
        rerender({ subject: 'a', value: 'three', save });
        await wait();
        expect(save).toHaveBeenCalledTimes(1);
        finish();
        await wait(0);
        expect(save).toHaveBeenLastCalledWith('three');
    });
});
