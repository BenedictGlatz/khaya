// The models a provider lists at /models, and which of them the app can use (#559).

/** A model of the provider. */
export interface AiModel {
    id: string;
    name: string;
    /** Whether it reads photos and can call the app's tools; null where the provider does not say. */
    readsPhotos: boolean | null;
    callsTools: boolean | null;
    /** Whether it answers in text; those that draw, listen or compare do not. */
    writesText: boolean | null;
    /** Whether it turns speech into text. */
    hears: boolean;
    /** US dollars for a million tokens, or null where the provider does not say. */
    price: { input: number; output: number } | null;
}

/** What a model is chosen for: answering in the chat, or drawing dishes. */
export type AiModelUse = 'chat' | 'images';

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const listHas = (list: unknown, entry: string): boolean | null => (Array.isArray(list) ? list.includes(entry) : null);

const priceOf = (pricing: unknown): AiModel['price'] => {
    if (!isObject(pricing)) return null;
    const { input, output } = pricing;
    return typeof input === 'number' && typeof output === 'number' ? { input, output } : null;
};

/**
 * Reads the answer of `/models`.
 * @param answer - The parsed answer
 * @returns The models that are ready, by name
 */
export const readModels = (answer: unknown): AiModel[] => {
    const data = isObject(answer) ? answer.data : null;
    if (!Array.isArray(data)) return [];
    return data
        .filter(isObject)
        .filter((model): model is Record<string, unknown> & { id: string } => typeof model.id === 'string' && model.id !== '' && model.is_ready !== false)
        .map(model => ({
            id: model.id,
            name: typeof model.name === 'string' && model.name !== '' ? model.name : model.id,
            readsPhotos: listHas(model.input_modalities, 'image'),
            callsTools: listHas(model.supported_features, 'tools'),
            writesText: listHas(model.output_modalities, 'text'),
            // Some providers list no more than names; Whisper is the one everybody runs.
            hears: /whisper|transcribe/i.test(model.id),
            price: priceOf(model.pricing),
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * The models to offer. Both uses work through the app's tools; the chat also reads photos. A model is left
 * out only where the provider says that it cannot: others than NEAR AI list no more than names.
 * @param models - Every model of the provider
 * @param use - What the model is for
 * @returns The ones to choose from
 */
export const modelsFor = (models: readonly AiModel[], use: AiModelUse): AiModel[] =>
    models.filter(model => model.callsTools !== false && model.writesText !== false && (use === 'images' || model.readsPhotos !== false));

/**
 * The models to test a key with, cheapest first. Only those the chat could use: the cheapest of all may be one that
 * turns speech into text, which refuses a question.
 * @param models - Every model of the provider
 * @returns The ones to try, in order
 */
export const testModels = (models: readonly AiModel[]): AiModel[] => {
    const cost = ({ price }: AiModel): number => (price ? price.input + price.output : Number.MAX_VALUE);
    return modelsFor(models, 'chat').sort((a, b) => cost(a) - cost(b));
};

/**
 * The model that turns speech into text.
 * @param models - Every model of the provider
 * @returns Its id, or null when the provider has none
 */
export const hearingModel = (models: readonly AiModel[]): string | null => models.find(({ hears }) => hears)?.id ?? null;
