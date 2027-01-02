import React from 'react';
import type * as ReactModule from 'react';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import type { GoalPhase, PlannedPhase } from '@core/calculations';
import { datePlannedPhases, phaseSpans, weightPlanLine } from '@core/calculations';
import { loadWeightHistory, saveWeightEntry } from '@core/storage';
import type { WeightHistory } from '@core/storage/types';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import PhaseWeightCard from './PhaseWeightCard';

// The way to every weigh-in navigates; the loading still runs once on mount, as in jest.setup.js.
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => {
    const { useEffect } = jest.requireActual<typeof ReactModule>('react');
    return {
        useFocusEffect: (load: () => void | (() => void)) => {
            useEffect(() => {
                const cleanup = load();
                return typeof cleanup === 'function' ? cleanup : undefined;
            // Once on mount, as a screen is focused once in these tests.
            // eslint-disable-next-line react-hooks/exhaustive-deps
            }, []);
        },
        useNavigation: () => ({ navigate: mockNavigate }),
    };
});

const CALORIES: Record<GoalPhase, number> = { bulk: 2900.4, cut: 2100.6, maintenance: 2500 };
const PACES: Record<GoalPhase, number> = { bulk: 0.3, cut: -0.6, maintenance: 0 };
const daysAgo = (days: number): string => toLocalISODate(addDays(new Date(), -days));
const weighIns = (...entries: [daysAgo: number, weight: number][]): WeightHistory =>
    Object.fromEntries(entries.map(([days, weight]) => [daysAgo(days), { weight, timestamp: '' }]));

interface CardOptions {
    phase?: GoalPhase;
    start?: Date;
    end?: Date;
    planned?: PlannedPhase[];
    initialWeight?: number;
}

const renderCard = ({ phase = 'bulk', start = addDays(new Date(), -60), end = addDays(new Date(), 20), planned = [], initialWeight = 0 }: CardOptions = {}) => {
    const onPhaseChange = jest.fn();
    const onEndDateChange = jest.fn();
    const onPlannedPhasesChange = jest.fn();
    const onPhaseGoalChange = jest.fn();
    const today = new Date();
    const dated = datePlannedPhases(planned, end, today);
    const screen = render(
        <ThemeProvider>
            <PhaseWeightCard
                phase={phase}
                range={{ start, end }}
                spans={phaseSpans({ phase, start, end, planned: dated, today })}
                plannedPhases={planned}
                onPhaseChange={onPhaseChange}
                caloriesFor={other => CALORIES[other]}
                onStartDateChange={jest.fn()}
                onEndDateChange={onEndDateChange}
                onPlannedPhasesChange={onPlannedPhasesChange}
                phaseGoal={null}
                goalBasis={{ tdee: 2800, weight: 95.6, phasePercents: { bulk: 10, cut: -15, maintenance: 3.5 }, manualOffset: 0 }}
                onPhaseGoalChange={onPhaseGoalChange}
                initialWeight={initialWeight}
                planLine={(entries, chartStart, days) => weightPlanLine({
                    weighIns: entries, chartStart, days, today, phase, phaseStart: start, phaseEnd: end, planned: dated, paceOf: other => PACES[other],
                })}
            />
        </ThemeProvider>,
    );
    const choose = (next: GoalPhase): void => {
        fireEvent.press(screen.getByTestId('phase-selector'));
        fireEvent.press(screen.getByTestId(`phase-option-${next}`));
    };
    return { ...screen, onPhaseChange, onEndDateChange, onPlannedPhasesChange, onPhaseGoalChange, choose };
};

beforeEach(() => {
    mockNavigate.mockClear();
    jest.mocked(saveWeightEntry).mockClear();
    jest.mocked(loadWeightHistory).mockResolvedValue({});
});
afterAll(() => jest.mocked(loadWeightHistory).mockResolvedValue({}));

describe('the phase on the card', () => {
    it('asks before ending a running phase early, showing the targets before and after', () => {
        const { onPhaseChange, choose, getByText, getByTestId } = renderCard();
        choose('cut');
        expect(onPhaseChange).not.toHaveBeenCalled();
        expect(getByText('PhaseWeightCard:switchTitle')).toBeTruthy();
        // 2900.4 kcal before, 2100.6 after, rounded.
        expect(getByTestId('phase-switch-calories')).toHaveTextContent(/2,?900.*PhaseWeightCard:kcal/);
        fireEvent.press(getByTestId('phase-switch-confirm'));
        expect(onPhaseChange).toHaveBeenCalledWith('cut');
    });

    it('still asks on the end day itself, and cancelling keeps the phase', () => {
        const { onPhaseChange, choose, getByText, queryByText } = renderCard({ end: new Date() });
        choose('maintenance');
        fireEvent.press(getByText('common:cancel'));
        expect(onPhaseChange).not.toHaveBeenCalled();
        expect(queryByText('PhaseWeightCard:switchTitle')).toBeNull();
    });

    it('switches without asking once the end date has passed, and not at all to the same phase', () => {
        const { onPhaseChange, choose, queryByText } = renderCard({ end: addDays(new Date(), -1) });
        choose('bulk');
        expect(onPhaseChange).not.toHaveBeenCalled();
        choose('cut');
        expect(queryByText('PhaseWeightCard:switchTitle')).toBeNull();
        expect(onPhaseChange).toHaveBeenCalledWith('cut');
    });

    it('says how much of the phase is left', () => {
        const said = (options: CardOptions): unknown => {
            const view = renderCard(options);
            const text = view.getByTestId('phase-day').props.children as unknown;
            view.unmount();
            return text;
        };
        expect(said({})).toBe('PhaseWeightCard:daysLeft');
        expect(said({ end: new Date() })).toBe('PhaseWeightCard:lastDay');
        expect(said({ end: addDays(new Date(), -3) })).toBe('PhaseWeightCard:over');
        expect(said({ start: addDays(new Date(), 3) })).toBe('PhaseWeightCard:startsOn');
    });

    it('lists each phase with its daily target, and opens both dates from the sheet', () => {
        const { getByTestId, getAllByText, getByText } = renderCard();
        fireEvent.press(getByTestId('phase-selector'));
        expect(getAllByText('PhasePickerModal:withCalories')).toHaveLength(3);
        fireEvent.press(getByTestId('phase-sheet-end'));
        expect(getByText('PhaseWeightCard:selectEndDate')).toBeTruthy();
        fireEvent.press(getByText('common:cancel'));
        fireEvent.press(getByTestId('phase-selector'));
        fireEvent.press(getByTestId('phase-sheet-start'));
        expect(getByText('PhaseWeightCard:selectStartDate')).toBeTruthy();
    });

    it('leads from the phase to planning further ones (#635)', () => {
        const { getByTestId } = renderCard();
        fireEvent.press(getByTestId('phase-selector'));
        fireEvent.press(getByTestId('phase-sheet-plan'));
        expect(getByTestId('planned-append')).toBeTruthy();
    });

    it('opens the planning sheet, and comes back to it from the end date', () => {
        const { getByTestId, onEndDateChange, onPlannedPhasesChange } = renderCard();
        fireEvent.press(getByTestId('phase-plan'));
        fireEvent.press(getByTestId('phase-plan-running'));
        fireEvent.press(getByTestId('phase-goal-end'));
        fireEvent.press(getByTestId('date-picker-confirm'));
        expect(onEndDateChange).toHaveBeenCalled();
        fireEvent.press(getByTestId('planned-append'));
        fireEvent.press(getByTestId('planned-add-cut'));
        expect(onPlannedPhasesChange).toHaveBeenCalledWith([{ phase: 'cut', weeks: 12 }]);
    });

    it('gives the running phase a goal and its end', () => {
        const { getByTestId, onPhaseGoalChange } = renderCard({ end: addDays(new Date(), 70) });
        fireEvent.press(getByTestId('phase-plan'));
        fireEvent.press(getByTestId('phase-plan-running'));
        fireEvent.press(getByTestId('phase-goal-percent-more'));
        fireEvent.press(getByTestId('phase-goal-weeks-more'));
        expect(onPhaseGoalChange).not.toHaveBeenCalled();
        fireEvent.press(getByTestId('phase-goal-done'));
        expect(onPhaseGoalChange).toHaveBeenCalledWith({ kind: 'percent', percent: 11 }, expect.any(Date));
        expect(toLocalISODate(onPhaseGoalChange.mock.calls[0]?.[1] as Date)).toBe(daysAgo(-77));
    });

    it('changes, moves and removes a planned phase from its sheet', () => {
        const planned: PlannedPhase[] = [{ phase: 'cut', weeks: 12 }, { phase: 'bulk', weeks: 8 }];
        const { getByTestId, onPlannedPhasesChange } = renderCard({ phase: 'maintenance', planned });
        const open = (index: number): void => fireEvent.press(getByTestId(`phase-plan-${index}`));
        fireEvent.press(getByTestId('phase-plan'));
        open(0);
        fireEvent.press(getByTestId('phase-goal-weeks-less'));
        fireEvent.press(getByTestId('phase-goal-done'));
        expect(onPlannedPhasesChange).toHaveBeenLastCalledWith([{ phase: 'cut', weeks: 11 }, planned[1]]);
        open(0);
        fireEvent.press(getByTestId('phase-goal-down'));
        expect(onPlannedPhasesChange).toHaveBeenLastCalledWith([planned[1], planned[0]]);
        fireEvent.press(getByTestId('phase-goal-close'));
        open(1);
        fireEvent.press(getByTestId('phase-goal-remove'));
        expect(onPlannedPhasesChange).toHaveBeenLastCalledWith([planned[0]]);
    });
});

describe('the weight on the card', () => {
    it('shows the weight given at setup and a hint while there are no weigh-ins', async () => {
        const { findByText, getByText, getByTestId } = renderCard({ initialWeight: 81 });
        expect(await findByText(/^81/)).toBeTruthy();
        expect(getByText('WeightChart:noData')).toBeTruthy();
        expect(getByTestId('weight-label')).toHaveTextContent('PhaseWeightCard:logWeight');
    });

    it('shows the latest weigh-in and whether it is from today', async () => {
        jest.mocked(loadWeightHistory).mockResolvedValue(weighIns([1, 80.5], [0, 80]));
        const today = renderCard();
        expect(await today.findByText(/^80/)).toBeTruthy();
        expect(today.getByTestId('weight-label')).toHaveTextContent('PhaseWeightCard:weightToday');
        today.unmount();
        jest.mocked(loadWeightHistory).mockResolvedValue(weighIns([2, 80.5]));
        const earlier = renderCard();
        expect(await earlier.findByText('PhaseWeightCard:weightOn')).toBeTruthy();
    });

    it('says what is missing for the chart, in the year view an entry from another month (#474)', async () => {
        const today = new Date();
        // Two weigh-ins in one month draw the month, but are one point of the year.
        const first = toLocalISODate(new Date(today.getFullYear(), today.getMonth(), 1));
        const second = toLocalISODate(new Date(today.getFullYear(), today.getMonth(), 2));
        jest.mocked(loadWeightHistory).mockResolvedValue({ [first]: { weight: 80.5, timestamp: '' } });
        const one = renderCard();
        expect(await one.findByText('WeightChart:oneMoreMonth')).toBeTruthy();
        one.unmount();

        jest.mocked(loadWeightHistory).mockResolvedValue({ [first]: { weight: 80.5, timestamp: '' }, [second]: { weight: 80, timestamp: '' } });
        const two = renderCard();
        await two.findByTestId('weight-chart');
        fireEvent.press(two.getByTestId('weight-view-year'));
        expect(two.getByText('WeightChart:oneMoreYear')).toBeTruthy();
    });

    it('logs a weight for today through the dialog', async () => {
        const { getByTestId, getByText, getByLabelText } = renderCard();
        await waitFor(() => expect(loadWeightHistory).toHaveBeenCalled());
        fireEvent.press(getByTestId('weight-card'));
        fireEvent.changeText(getByLabelText('WeightField:weight'), '79,4');
        fireEvent.press(getByText('common:save'));
        await waitFor(() => expect(saveWeightEntry).toHaveBeenCalledWith(toLocalISODate(new Date()), 79.4));
    });

    it("opens the dialog with today's saved weight, e.g. one imported from Apple Health", async () => {
        jest.mocked(loadWeightHistory).mockResolvedValue(weighIns([0, 98.3]));
        const { findByText, getByTestId, getByLabelText } = renderCard();
        await findByText(/^98.3/);
        fireEvent.press(getByTestId('weight-card'));
        expect(getByLabelText('WeightField:weight').props.value).toBe('98.3');
    });

    it('reloads when the app comes back to the foreground, and once more a little later', async () => {
        let emitChange: (state: AppStateStatus) => void = () => undefined;
        const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
            emitChange = listener as (state: AppStateStatus) => void;
            return { remove: jest.fn() };
        });
        const { findByText } = renderCard();
        await findByText('WeightChart:noData');
        jest.useFakeTimers();
        try {
            const loadsBefore = jest.mocked(loadWeightHistory).mock.calls.length;
            jest.mocked(loadWeightHistory).mockResolvedValue(weighIns([0, 98.3]));
            await act(async () => { emitChange('active'); });
            expect(jest.mocked(loadWeightHistory).mock.calls.length).toBe(loadsBefore + 1);
            await act(async () => { jest.advanceTimersByTime(10000); });
            expect(jest.mocked(loadWeightHistory).mock.calls.length).toBe(loadsBefore + 2);
        } finally {
            jest.useRealTimers();
            spy.mockRestore();
        }
        expect(await findByText(/^98.3/)).toBeTruthy();
    });

    it('opens the page with every weigh-in', () => {
        const { getByTestId } = renderCard();
        fireEvent.press(getByTestId('weight-log-open'));
        expect(mockNavigate).toHaveBeenCalledWith('WeightLog');
    });
});

describe('the curve and the plan', () => {
    const planned: PlannedPhase[] = [{ phase: 'cut', weeks: 12 }, { phase: 'bulk', weeks: 16 }];
    // The SVG mock names every text alike, so the names of the phases are told by their key. The short first part has no room for its name's key.
    const phaseNamesDrawn = (view: ReturnType<typeof renderCard>): unknown[] =>
        view.getAllByTestId('SvgText').map(text => text.props.children as unknown).filter(text => typeof text === 'string' && text.startsWith('phaseNames:'));
    const isShown = (view: ReturnType<typeof renderCard>, name: string): unknown => view.getByTestId(`weight-view-${name}`).props.accessibilityState;

    it('starts with the phases once some are planned, otherwise with the month', async () => {
        jest.mocked(loadWeightHistory).mockResolvedValue(weighIns([3, 95.8], [1, 95.6]));
        const withPlan = renderCard({ phase: 'maintenance', planned });
        expect(await withPlan.findByText('PhaseWeightCard:afterCut')).toBeTruthy();
        expect(isShown(withPlan, 'phases')).toMatchObject({ selected: true });
        // Where maintenance and the cut end; the bulk ends with the chart.
        expect(phaseNamesDrawn(withPlan)).toEqual(['phaseNames:cut', 'phaseNames:bulk']);
        fireEvent.press(withPlan.getByTestId('weight-view-month'));
        expect(withPlan.getByTestId('weight-forecast')).toHaveTextContent('PhaseWeightCard:onDay');
        withPlan.unmount();

        const without = renderCard({ phase: 'maintenance' });
        await without.findByTestId('weight-chart');
        expect(isShown(without, 'month')).toMatchObject({ selected: true });
    });

    it('draws the planned phases from a single weigh-in', async () => {
        jest.mocked(loadWeightHistory).mockResolvedValue(weighIns([1, 95.6]));
        const view = renderCard({ phase: 'maintenance', planned });
        await view.findByTestId('weight-chart');
        expect(view.getAllByTestId('Path').some(path => path.props.strokeDasharray)).toBe(true);
    });

    it('asks for a weight where the plan has nothing to start from', async () => {
        const { findByText } = renderCard({ phase: 'maintenance', planned });
        expect(await findByText('WeightChart:noPlan')).toBeTruthy();
    });
});
