import { AccessibilityInfo } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useReducedMotion } from './useReducedMotion';

describe('useReducedMotion', () => {
    afterEach(() => jest.restoreAllMocks());

    it('follows the device setting, also when it changes', async () => {
        let notify: (enabled: boolean) => void = () => undefined;
        jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
        jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_event, handler) => {
            notify = handler as unknown as (enabled: boolean) => void;
            return { remove: jest.fn() } as unknown as ReturnType<typeof AccessibilityInfo.addEventListener>;
        });

        const { result } = renderHook(() => useReducedMotion());
        await waitFor(() => expect(result.current).toBe(true));
        act(() => notify(false));
        expect(result.current).toBe(false);
    });
});
