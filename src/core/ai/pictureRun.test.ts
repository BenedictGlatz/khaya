import { DISH_IMAGE_REFERENCES } from '@core/dishImage';
import { NO_AI_SETTINGS, getDishById, loadAiSettings, loadAllIngredients, updateDish } from '@core/storage';
import type { Dish, Ingredient } from '@core/storage/types';
import { onPictureRunChange, pictureRun, startPictureRun, stopPictureRun } from './pictureRun';
import { countTurn } from './spending';

jest.mock('./spending', () => ({ countTurn: jest.fn(() => Promise.resolve(null)) }));

const SVG = DISH_IMAGE_REFERENCES[0]?.svg ?? '';
const ACCESS = { address: 'https://ai.example.com/v1', key: 'secret', chatModel: 'chat', imageModel: 'draws' };
const fetchMock = jest.fn();
const answer = (body: unknown, status = 200): unknown => ({ ok: status === 200, status, json: async () => body });
const says = (content: string): unknown => answer({ choices: [{ message: { role: 'assistant', content } }], usage: { prompt_tokens: 1_000_000, completion_tokens: 100_000 } });
const MODELS = answer({ data: [{ id: 'draws', pricing: { input: 1, output: 10 } }] });
const dish = (id: number): Dish => ({ id, name: `Dish ${id}`, servings: 2, ingredients: [{ ingredientId: 1, grams: 50 }, { ingredientId: 2, grams: 200 }] } as Dish);
const sent = (request: number) => JSON.parse((fetchMock.mock.calls[request] as [string, RequestInit])[1].body as string) as { model: string; tools?: unknown; messages: { content: string }[] };

beforeEach(() => {
    jest.clearAllMocks();
    fetchMock.mockReset().mockResolvedValueOnce(MODELS);
    global.fetch = fetchMock;
    jest.mocked(loadAiSettings).mockResolvedValue({ ...NO_AI_SETTINGS, access: { ...NO_AI_SETTINGS.access, near: ACCESS } });
    jest.mocked(loadAllIngredients).mockResolvedValue([{ id: 1, name: 'Oats' }, { id: 2, name: 'Milk' }] as Ingredient[]);
    jest.mocked(getDishById).mockImplementation(async id => dish(id));
    jest.mocked(updateDish).mockResolvedValue(true);
});

describe('the run through the dishes without a picture (#615)', () => {
    it('draws each with the model for pictures, and keeps it waiting for the user', async () => {
        fetchMock.mockResolvedValue(says(`Here you are:\n${SVG}`));
        const steps: number[] = [];
        const stopListening = onPictureRunChange(({ done }) => steps.push(done));
        await startPictureRun([7, 8]);
        stopListening();
        expect(sent(1).model).toBe('draws');
        expect(sent(1).tools).toBeUndefined();
        expect(sent(1).messages[1]?.content).toContain('200 g Milk, 50 g Oats');
        expect(updateDish).toHaveBeenCalledTimes(2);
        expect(updateDish).toHaveBeenCalledWith(7, { name: 'Dish 7', servings: 2, ingredients: dish(7).ingredients, pendingImage: expect.stringContaining('<svg') });
        expect(pictureRun()).toEqual({ isRunning: false, dishId: null, done: 2, total: 2, drawn: 2, problem: null });
        expect(steps).toContain(1);
        expect(countTurn).toHaveBeenCalledTimes(2);
        expect(jest.mocked(countTurn).mock.calls[0]?.[0]).toBeCloseTo(2);
    });

    it('has a refused picture mended, and goes on without one when that fails', async () => {
        fetchMock.mockResolvedValueOnce(says('<svg viewBox="0 0 48 48"><text>Hi</text></svg>')).mockResolvedValueOnce(says(SVG)).mockResolvedValue(says('I cannot draw.'));
        await startPictureRun([7, 8]);
        expect(sent(2).messages.at(-1)?.content).toContain('refused');
        expect(pictureRun()).toMatchObject({ done: 2, drawn: 1, problem: null });
        // The models, two tries for the first, three for the second.
        expect(fetchMock).toHaveBeenCalledTimes(6);
    });

    it('ends when the provider does not answer as it should', async () => {
        fetchMock.mockResolvedValue(answer({}, 402));
        await startPictureRun([7, 8]);
        expect(pictureRun()).toMatchObject({ isRunning: false, done: 0, problem: 'credit' });
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('stops when asked to, and runs only once at a time', async () => {
        fetchMock.mockImplementation(async () => { stopPictureRun(); return says(SVG); });
        const first = startPictureRun([7, 8]);
        await startPictureRun([9]);
        await first;
        expect(updateDish).not.toHaveBeenCalled();
        expect(pictureRun()).toMatchObject({ isRunning: false, total: 2, drawn: 0, problem: null });
    });
});
