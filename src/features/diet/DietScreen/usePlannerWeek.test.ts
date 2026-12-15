import { renderHook, act } from '@testing-library/react-native';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { forgetPlannerDay, usePlannerWeek } from './usePlannerWeek';

describe('usePlannerWeek', () => {
    beforeEach(() => forgetPlannerDay());

    it('stays on the chosen day when the planner is mounted afresh, as after a sync', () => {
        const first = renderHook(() => usePlannerWeek(1));
        const tomorrow = toLocalISODate(addDays(new Date(), 1));
        act(() => first.result.current.goToDate(tomorrow));
        first.unmount();

        const second = renderHook(() => usePlannerWeek(1));
        expect(second.result.current.selectedDate).toBe(tomorrow);
    });

    it('starts on today, in a seven-day week beginning on the chosen weekday', () => {
        const { result } = renderHook(() => usePlannerWeek(1));
        expect(result.current.week).toHaveLength(7);
        expect(result.current.week[0]?.weekday).toBe(1);
        expect(result.current.selectedDate).toBe(toLocalISODate(new Date()));
        expect(result.current.weekOffset).toBe(0);
    });

    it('steps a week back and forward, and returns to today', () => {
        const { result } = renderHook(() => usePlannerWeek(1));
        act(() => result.current.nextWeek());
        expect(result.current.weekOffset).toBe(1);
        act(() => result.current.previousWeek());
        act(() => result.current.previousWeek());
        expect(result.current.weekOffset).toBe(-1);
        act(() => result.current.goToToday());
        expect(result.current.weekOffset).toBe(0);
        expect(result.current.selectedDate).toBe(toLocalISODate(new Date()));
    });

    it('jumps to a date picked in the calendar', () => {
        const { result } = renderHook(() => usePlannerWeek(1));
        const inTwoWeeks = toLocalISODate(addDays(new Date(), 14));
        act(() => result.current.goToDate(inTwoWeeks));
        expect(result.current.selectedDate).toBe(inTwoWeeks);
        expect(result.current.weekOffset).toBe(2);
    });

    it('keeps the selected date when the first weekday changes', () => {
        const { result, rerender } = renderHook(({ start }: { start: number }) => usePlannerWeek(start), { initialProps: { start: 1 } });
        const selected = result.current.selectedDate;
        rerender({ start: 0 });
        expect(result.current.week[0]?.weekday).toBe(0);
        expect(result.current.selectedDate).toBe(selected);
    });
});
