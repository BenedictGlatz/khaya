import { loadAllIngredientsFromDB, loadAppSettingFromDB, saveAppSettingToDB, updateIngredientInDB } from '../database';
import type { Ingredient } from '../types';
import { loadAccentHue, loadClaudeNotes, moveSection, saveAccentHue, saveClaudeNotes } from './preferences';

jest.mock('../database', () => ({
    loadAllIngredientsFromDB: jest.fn(),
    loadAppSettingFromDB: jest.fn(),
    saveAppSettingToDB: jest.fn(() => Promise.resolve(true)),
    updateIngredientInDB: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('./ensureDb', () => ({ ensureDbInitialized: jest.fn(() => Promise.resolve()) }));

const ingredient = (id: number, storeSection: string | null): Ingredient => ({
    id, name: `Item ${id}`, gramsPerPackage: 500, gramsInStock: 0, caloriesPer100g: 100, proteinPer100g: 10,
    carbsPer100g: 10, fatPer100g: 1, pricePerPackage: 2, pricePerKg: 4, storeSection, createdAt: '', updatedAt: '',
});

describe('moveSection', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(loadAppSettingFromDB).mockResolvedValue({ 1: 'Produce', 2: 'Bakery', 3: 'Dairy' });
        jest.mocked(loadAllIngredientsFromDB).mockResolvedValue([
            ingredient(10, '1'), ingredient(11, '2'), ingredient(12, '3'), ingredient(13, null),
        ]);
    });

    it('renumbers the sections and moves the ingredients filed under them along', async () => {
        // Dairy to the top: Dairy 1, Produce 2, Bakery 3.
        const names = await moveSection('3', 0);
        expect(names).toEqual({ 1: 'Dairy', 2: 'Produce', 3: 'Bakery' });
        expect(saveAppSettingToDB).toHaveBeenCalledWith('section_names', names);

        const moved = jest.mocked(updateIngredientInDB).mock.calls.map(([id, data]) => [id, data.storeSection]);
        expect(moved).toEqual([[10, '2'], [11, '3'], [12, '1']]);
    });

    it('writes nothing when the section stays where it is', async () => {
        expect(await moveSection('2', 1)).toEqual({ 1: 'Produce', 2: 'Bakery', 3: 'Dairy' });
        expect(saveAppSettingToDB).not.toHaveBeenCalled();
        expect(updateIngredientInDB).not.toHaveBeenCalled();
    });
});

describe('notes for Claude', () => {
    beforeEach(() => jest.clearAllMocks());

    it('are stored as an app setting of their own', async () => {
        expect(await saveClaudeNotes('Dinner warm')).toBe(true);
        expect(saveAppSettingToDB).toHaveBeenCalledWith('claude_notes', 'Dinner warm');
    });

    it('read back as text, and as empty text when none or something else is stored', async () => {
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce('Dinner warm');
        expect(await loadClaudeNotes()).toBe('Dinner warm');
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(null);
        expect(await loadClaudeNotes()).toBe('');
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce({ not: 'text' });
        expect(await loadClaudeNotes()).toBe('');
    });
});

describe('accent colour', () => {
    beforeEach(() => jest.clearAllMocks());

    it('is stored as the hue, or null for the default', async () => {
        expect(await saveAccentHue(200)).toBe(true);
        expect(saveAppSettingToDB).toHaveBeenCalledWith('accent_hue', 200);
        await saveAccentHue(null);
        expect(saveAppSettingToDB).toHaveBeenLastCalledWith('accent_hue', null);
    });

    it('reads back a number, and null for anything else', async () => {
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(200);
        expect(await loadAccentHue()).toBe(200);
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce('blue');
        expect(await loadAccentHue()).toBeNull();
        jest.mocked(loadAppSettingFromDB).mockResolvedValueOnce(null);
        expect(await loadAccentHue()).toBeNull();
    });
});
