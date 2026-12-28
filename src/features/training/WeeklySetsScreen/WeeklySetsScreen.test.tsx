import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { loadActiveSplitId, loadStoredExercises, loadTrainingSplits, loadUserProfile, saveMuscleFocuses, saveTrainingSplit } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import { trainingStart } from '@core/training';
import type { TrainingSplit } from '@core/training';
import type { RootScreenProps } from '@navigation/types';
import { changeSettingInfo } from '@shared/useSettingInfo';
import { ThemeProvider } from '@theme/ThemeContext';
import WeeklySetsScreen from './WeeklySetsScreen';

const entry = (exerciseId: string, sets: number, drops = 0) => ({ id: `e-${exerciseId}`, exerciseId, sets, reps: 8, drops });
let split: TrainingSplit;
const navigation = { navigate: jest.fn(), goBack: jest.fn() };
const open = async (): Promise<void> => {
    render(<ThemeProvider><WeeklySetsScreen {...({ navigation } as unknown as RootScreenProps<'WeeklySets'>)} /></ThemeProvider>);
    await screen.findByTestId('weekly-sets');
};
const press = (testID: string): Promise<void> => act(async () => { fireEvent.press(screen.getByTestId(testID)); });
const withExperience = (years: number): void => {
    jest.mocked(loadUserProfile).mockResolvedValue({ settings: { trainingSince: trainingStart(years, new Date()) } } as unknown as UserProfile);
};

beforeEach(() => {
    jest.clearAllMocks();
    split = { id: 's1', name: 'My split', createdAt: '2026-12-01', days: [
        { id: 'd1', name: 'Push', exercises: [entry('bbBenchpress1ct', 3, 2), entry('own-1', 2)] },
        { id: 'd2', name: 'Pull', exercises: [entry('own-2', 4)] },
    ] };
    jest.mocked(loadTrainingSplits).mockImplementation(async () => [split]);
    jest.mocked(saveTrainingSplit).mockImplementation(async saved => { split = saved; return true; });
    jest.mocked(loadStoredExercises).mockResolvedValue([
        { id: 'own-1', name: 'My fly', muscles: { chest: 1 } }, { id: 'own-2', name: 'My row', muscles: { lats: 1, traps: 0.5 } }, { id: 'own-3', name: 'My shrug', muscles: { traps: 1 } },
    ]);
    jest.mocked(loadActiveSplitId).mockResolvedValue('s1');
    jest.mocked(loadUserProfile).mockResolvedValue(null);
});
afterEach(() => act(async () => { await changeSettingInfo({ studies: false, hints: true }); }));

describe('WeeklySetsScreen', () => {
    it('shows one number for each part, drop sets counted in, and how well it is trained', async () => {
        await open();
        expect(screen.getByTestId('weekly-sets-chest-count')).toHaveTextContent('7');
        expect(screen.getByTestId('weekly-sets-chest-trained')).toBeTruthy();
        expect(screen.getByTestId('weekly-sets-abs-low')).toBeTruthy();
        // The legs are counted in parts.
        expect(screen.queryByTestId('weekly-sets-legs')).toBeNull();
        await press('weekly-sets-leave');
        expect(navigation.goBack).toHaveBeenCalled();
    });

    it('tells how far a part goes beyond the best range', async () => {
        split.days[0]?.exercises.push(entry('own-1', 20));
        await open();
        expect(screen.getByTestId('weekly-sets-chest-high')).toBeTruthy();
        expect(screen.getByTestId('weekly-sets-chest-beyond')).toBeTruthy();
        // The colour is explained as soon as there is some of it.
        expect(screen.getByTestId('legend-high')).toBeTruthy();
    });

    it('asks for nothing at the optional muscles, which come last', async () => {
        await open();
        const counts = screen.getAllByTestId(/^weekly-sets-\w+-count$/).map(({ props }) => props.testID);
        expect(counts.slice(-2)).toEqual(['weekly-sets-forearms-count', 'weekly-sets-otherLegs-count']);
        for (const part of ['forearms', 'otherLegs']) {
            expect(screen.getByTestId(`weekly-sets-${part}-count`)).toBeTruthy();
            expect(within(screen.getByTestId(`weekly-sets-${part}`)).queryByRole('button')).toBeNull();
        }
    });

    it('marks a weak point, for the legs a single muscle', async () => {
        await open();
        await press('weekly-sets-chest');
        await press('focus-weak');
        expect(saveMuscleFocuses).toHaveBeenCalledWith({ chest: 'weak' });
        await press('weekly-sets-quads');
        await press('focus-strong');
        expect(saveMuscleFocuses).toHaveBeenLastCalledWith(expect.objectContaining({ quads: 'strong' }));
    });

    it('gives a tip only where a study says something, and only with the hints on', async () => {
        await open();
        await press('weekly-sets-chest');
        expect(screen.getByTestId('tip-chest')).toBeTruthy();
        await act(async () => { await changeSettingInfo({ hints: false }); });
        expect(screen.queryByTestId('tip-chest')).toBeNull();
        expect(screen.getByTestId('best-range-chest')).toBeTruthy();
        await act(async () => { await changeSettingInfo({ hints: true }); });
        await press('weekly-sets-biceps');
        expect(screen.queryByTestId('tip-biceps')).toBeNull();
    });

    it('asks for the experience while it is missing', async () => {
        await open();
        await press('best-range-profile');
        expect(navigation.navigate).toHaveBeenCalledWith('ProfileSetup');
        screen.unmount();
        withExperience(2);
        await open();
        await waitFor(() => expect(screen.queryByTestId('best-range-profile')).toBeNull());
    });

    it('names one source for the range of each level, only with studies switched on', async () => {
        await open();
        expect(screen.queryByTestId('best-range-source')).toBeNull();
        screen.unmount();
        await act(async () => { await changeSettingInfo({ studies: true }); });
        for (const [years, source] of [[2, /Nippard/], [6, /Baz-Valle/]] as const) {
            withExperience(years);
            await open();
            expect(within(screen.getByTestId('best-range-source')).getAllByRole('link')).toHaveLength(1);
            expect(screen.getByTestId('best-range-source')).toHaveTextContent(source);
            screen.unmount();
        }
    });

    it('shows where the sets of a muscle come from, and changes them', async () => {
        await open();
        await press('weekly-sets-back');
        // A muscle without sets is there too.
        expect(screen.getByTestId('weekly-sets-muscle-lowerBack')).toBeTruthy();
        await press('weekly-sets-muscle-traps');
        expect(screen.getByTestId('muscle-total')).toHaveTextContent('2');
        await press('muscle-own-2-more');
        await waitFor(() => expect(screen.getByTestId('muscle-own-2-sets')).toHaveTextContent('5'));
        expect(screen.getByTestId('muscle-total')).toHaveTextContent('2.5');
        expect(split.days[1]?.exercises[0]?.sets).toBe(5);
    });

    it('adds an exercise that hits the muscle fully to the training asked for', async () => {
        await open();
        await press('weekly-sets-back');
        await press('weekly-sets-muscle-traps');
        await press('muscle-add-own-3');
        await press('muscle-add-to-d2');
        await waitFor(() => expect(screen.getByTestId('muscle-source-own-3')).toBeTruthy());
        expect(split.days[1]?.exercises.map(({ exerciseId }) => exerciseId)).toEqual(['own-2', 'own-3']);
        expect(screen.queryByTestId('muscle-add-own-3')).toBeNull();
    });

    it('sets endurance apart from the sets, and says in a muscle what each is good for', async () => {
        const bag = { ...entry('heavyBag', 6), reps: 0, seconds: 180 };
        split = { ...split, days: [...split.days, { id: 'd3', name: 'Boxing', weekdays: [1, 4, 6], exercises: [bag, entry('lateralRaises', 3)] }] };
        await open();
        expect(screen.getByTestId('endurance-week')).toBeTruthy();
        expect(screen.getByTestId('weekly-sets-shoulders-endurance')).toHaveTextContent('training:endurance_high');
        expect(screen.queryByTestId('weekly-sets-chest-endurance')).toBeNull();
        await press('weekly-sets-shoulders');
        await press('weekly-sets-muscle-sideDelts');
        expect(screen.getByTestId('muscle-endurance-boxing-hard')).toBeTruthy();
        expect(screen.getByTestId('muscle-load')).toHaveTextContent(/load_high/);
    });

    it('opens a muscle that has endurance and no sets', async () => {
        split = { ...split, days: [...split.days, { id: 'd3', name: 'Run', exercises: [{ ...entry('treadmill', 1), reps: 0, seconds: 3600 }] }] };
        await open();
        await press('weekly-sets-otherLegs');
        expect(screen.getByTestId('muscle-title')).toHaveTextContent('training:muscle_calves');
        expect(screen.getByText('MuscleSheet:onlyEndurance')).toBeTruthy();
    });

    it('is a page about endurance for a plan with nothing else', async () => {
        split = { ...split, days: [{ id: 'd3', name: 'Run', exercises: [{ ...entry('treadmill', 1), reps: 0, seconds: 3600 }] }] };
        render(<ThemeProvider><WeeklySetsScreen {...({ navigation } as unknown as RootScreenProps<'WeeklySets'>)} /></ThemeProvider>);
        await screen.findByTestId('endurance-overview');
        expect(screen.queryByTestId('weekly-sets')).toBeNull();
        await press('load-otherLegs');
        expect(screen.getByTestId('muscle-endurance')).toBeTruthy();
    });
});
