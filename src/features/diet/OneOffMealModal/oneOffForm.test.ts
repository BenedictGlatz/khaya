import { EMPTY_ONE_OFF_FORM, oneOffFromForm } from './oneOffForm';

describe('oneOffFromForm', () => {
    it('needs a name and the calories', () => {
        expect(oneOffFromForm(EMPTY_ONE_OFF_FORM)).toBeNull();
        expect(oneOffFromForm({ ...EMPTY_ONE_OFF_FORM, name: 'Döner' })).toBeNull();
        expect(oneOffFromForm({ ...EMPTY_ONE_OFF_FORM, calories: '700' })).toBeNull();
    });

    it('takes empty macros as 0 and reads a decimal comma', () => {
        expect(oneOffFromForm({ ...EMPTY_ONE_OFF_FORM, name: ' Döner ', calories: '700', protein: '35,5', carbs: '', fat: '30' }))
            .toEqual({ name: 'Döner', calories: 700, protein: 35.5, carbs: 0, fat: 30 });
    });

    it('refuses a value that is not a number', () => {
        expect(oneOffFromForm({ ...EMPTY_ONE_OFF_FORM, name: 'Döner', calories: '700', protein: 'viel', carbs: '', fat: '' })).toBeNull();
        expect(oneOffFromForm({ ...EMPTY_ONE_OFF_FORM, name: 'Döner', calories: '700', sugar: 'viel' })).toBeNull();
    });
});
