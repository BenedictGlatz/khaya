import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { deleteExercise, loadActiveSplitId, loadStoredExercises, loadTrainingSplits, saveExercise, saveTrainingSplit } from '@core/storage';
import type { StoredExercise, TrainingSplit } from '@core/training';
import { setAlertPresenter } from '@core/utils/confirmAlert';
import type { AlertRequest } from '@core/utils/confirmAlert';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import ExercisesScreen from './ExercisesScreen';

const split: TrainingSplit = {
    id: 's1', name: 'My split', createdAt: '2026-12-01',
    days: [{ id: 'd1', name: 'Push', exercises: [{ id: 'e1', exerciseId: 'dips', sets: 3, reps: 8, drops: 0 }, { id: 'e2', exerciseId: 'own-1', sets: 2, reps: 10, drops: 0 }] }],
};
let own: StoredExercise[];
const navigation = { goBack: jest.fn() };
const open = async (): Promise<void> => {
    render(<ThemeProvider><ExercisesScreen {...({ navigation } as unknown as RootScreenProps<'Exercises'>)} /></ThemeProvider>);
    await act(async () => { await Promise.resolve(); });
};
const press = (testID: string): Promise<void> => act(async () => { fireEvent.press(screen.getByTestId(testID)); });
const lastSaved = () => jest.mocked(saveExercise).mock.lastCall?.[0];

beforeEach(() => {
    jest.clearAllMocks();
    own = [{ id: 'own-1', name: 'My fly', muscles: { chest: 1 } }];
    jest.mocked(loadTrainingSplits).mockResolvedValue([split]);
    jest.mocked(loadActiveSplitId).mockResolvedValue('s1');
    jest.mocked(loadStoredExercises).mockImplementation(async () => own);
    jest.mocked(saveExercise).mockImplementation(async exercise => { own = [...own.filter(({ id }) => id !== exercise.id), exercise]; return true; });
});
afterEach(() => setAlertPresenter(null));

describe('ExercisesScreen', () => {
    it('shows the exercises of a tile by muscle, and goes back to the tiles first', async () => {
        await open();
        await press('exercise-tile-shoulders');
        await press('exercise-heading-rearDelts');
        expect(within(screen.getByTestId('exercise-section-rearDelts')).getByTestId('exercise-cableFacepull')).toBeTruthy();
        expect(screen.queryByTestId('exercise-cableFacepull-add')).toBeNull();
        await press('exercises-back');
        expect(navigation.goBack).not.toHaveBeenCalled();
        await press('exercises-back');
        expect(navigation.goBack).toHaveBeenCalled();
    });

    it('stores only the shares of a changed library exercise, so its name stays translated', async () => {
        await open();
        fireEvent.changeText(screen.getByTestId('exercise-search'), 'legpress');
        await press('exercise-legpress');
        await press('share-quads-less');
        await waitFor(() => expect(saveExercise).toHaveBeenCalled());
        expect(screen.getByTestId('exercise-form')).toBeTruthy();
        expect(lastSaved()).toMatchObject({ id: 'legpress', muscles: { quads: 0.9, glutes: 1 } });
        expect(lastSaved()).not.toHaveProperty('name');
    });

    it('asks before deleting an own exercise, and takes it out of the plans', async () => {
        const asked: AlertRequest[] = [];
        setAlertPresenter(request => { asked.push(request); });
        await open();
        await press('exercise-tile-chest');
        await press('exercise-own-1');
        await press('exercise-remove');
        expect(deleteExercise).not.toHaveBeenCalled();
        await act(async () => { asked[0]?.onConfirm?.(); });
        await waitFor(() => expect(deleteExercise).toHaveBeenCalledWith('own-1'));
        expect(jest.mocked(saveTrainingSplit).mock.lastCall?.[0].days[0]?.exercises.map(({ id }) => id)).toEqual(['e1']);
    });

    it('makes a stretch with its part of the body, its measure and its sides (#512)', async () => {
        await open();
        await press('exercise-tile-sport:stretching');
        await press('exercise-add');
        fireEvent.changeText(screen.getByTestId('exercise-name'), 'Frog');
        await press('stretch-area-hips');
        await press('exercise-measure-sets');
        fireEvent(screen.getByTestId('exercise-each-side'), 'valueChange', true);
        expect(screen.queryByTestId('exercise-measure-minutes')).toBeNull();
        await press('exercise-save');
        expect(lastSaved()).toMatchObject({ name: 'Frog', sport: 'stretching', area: 'hips', measure: 'sets', eachSide: true });
        expect(within(screen.getByTestId('exercise-section-hips')).getByTestId(`exercise-${lastSaved()?.id}`)).toBeTruthy();
    });

    it('starts a new sport from its tile, and shows it', async () => {
        await open();
        await press('exercise-new-sport');
        fireEvent.changeText(screen.getByTestId('exercise-name'), 'Wall');
        fireEvent.changeText(screen.getByTestId('exercise-sport-name'), 'Climbing');
        await press('exercise-save');
        expect(screen.getByTestId('exercises-title')).toHaveTextContent('Climbing');
        expect(lastSaved()).not.toHaveProperty('area');
    });

    it('asks a new sport what it trains, how strenuous it is and, if wanted, which muscles it demands', async () => {
        await open();
        await press('exercise-add');
        fireEvent.changeText(screen.getByTestId('exercise-name'), 'Hall');
        await press('exercise-sport-');
        fireEvent.changeText(screen.getByTestId('exercise-sport-name'), 'Climbing');
        await press('exercise-measure-minutes');
        await press('exercise-trains-both');
        await press('exercise-effort-hard');
        expect(screen.queryByTestId('demand-back')).toBeNull();
        await press('exercise-muscles');
        await press('demand-forearms');
        await press('demand-forearms');
        await press('demand-biceps');
        await press('exercise-save');
        expect(lastSaved()).toMatchObject({ sport: 'Climbing', measure: 'minutes', trains: 'both', effort: 'hard', demands: { forearms: 'strong', biceps: 'some', brachialis: 'some' } });
    });

    it('sums up what is known of a sport, and asks strength nothing new', async () => {
        await open();
        fireEvent.changeText(screen.getByTestId('exercise-search'), 'heavyBag');
        await press('exercise-heavyBag');
        expect(screen.queryByTestId('exercise-effort-hard')).toBeNull();
        await press('exercise-endurance');
        await press('exercise-effort-medium');
        await waitFor(() => expect(lastSaved()).toMatchObject({ id: 'heavyBag', effort: 'medium', demands: { frontDelts: 'strong' } }));
        await press('exercise-measure-sets');
        expect(screen.queryByTestId('exercise-endurance')).toBeNull();
        expect(screen.queryByTestId('exercise-trains-both')).toBeNull();
    });
});
