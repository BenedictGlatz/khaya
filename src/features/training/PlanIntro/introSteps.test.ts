import type { TrainingDay, TrainingSplit } from '@core/training';
import { introStep } from './introSteps';

const entry = { id: 'e', exerciseId: 'dips', sets: 3, reps: 8, drops: 0 };
const day = (id: string, more: Partial<TrainingDay> = {}): TrainingDay => ({ id, name: id, exercises: [], ...more });
const empty: TrainingSplit = { id: 's', name: 'Mine', createdAt: '', days: [] };
const withEmptyDay: TrainingSplit = { ...empty, days: [day('one')] };
const filled: TrainingSplit = { ...empty, days: [day('one', { exercises: [entry] }), day('two')] };

describe('introStep', () => {
    it('leads through the first plan, by where the sheet is', () => {
        expect(introStep('new', { step: 'plan', split: empty })).toMatchObject({ say: 'flow', number: 1 });
        expect(introStep('begun', { step: 'flow', split: empty })).toMatchObject({ say: 'day', number: 2 });
        expect(introStep('begun', { step: 'day', split: withEmptyDay, dayId: 'one' })).toMatchObject({ say: 'exercises', number: 3 });
        // Nothing over the list to choose from.
        expect(introStep('begun', { step: 'exercises', split: withEmptyDay, dayId: 'one' })).toBeNull();
        expect(introStep('begun', { step: 'day', split: filled, dayId: 'one' })).toMatchObject({ say: 'muscles', number: 4 });
        expect(introStep('begun', { step: 'flow', split: filled })).toMatchObject({ say: 'muscles', number: 4 });
        expect(introStep('begun', { step: 'muscles', split: filled })).toBeNull();
    });

    it('has a rhythm begin with the button, as there is no day to tap yet', () => {
        expect(introStep('begun', { step: 'flow', split: { ...empty, rhythm: true } })).toEqual({ say: 'create', target: 'create', number: 2 });
    });

    it('leaves alone who went back without exercises, and asks for them in another training', () => {
        expect(introStep('begun', { step: 'flow', split: withEmptyDay })).toBeNull();
        expect(introStep('begun', { step: 'day', split: filled, dayId: 'two' })).toMatchObject({ say: 'exercises' });
    });

    it('has only a hint for a plan from before, and nothing once it is over', () => {
        expect(introStep('new', { step: 'plan', split: filled })).toBeNull();
        expect(introStep('new', { step: 'flow', split: filled })).toEqual({ say: 'keys', target: 'day' });
        expect(introStep('over', { step: 'flow', split: filled })).toBeNull();
        expect(introStep('over', { step: 'plan', split: empty })).toBeNull();
    });
});
