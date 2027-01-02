/**
 * What the web tests share: data to start the app with, and the gestures a
 * finger makes. The app keeps its data in the browser's IndexedDB under the keys
 * of `src/core/storage/web/keys.ts`, and at its first start takes over what
 * localStorage holds (ADR 0056). So a test seeds localStorage before the app
 * loads instead of clicking through the forms each time.
 */
import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

/** Sugar and fibre in g, each typed or estimated (#567). */
export type StoredSugarFibre = Partial<Record<'sugar' | 'fibre', { amount: number; origin: 'typed' | 'estimate' }>>;

/** An ingredient as the web backend stores it. */
export interface StoredIngredient {
    id: number;
    name: string;
    caloriesPer100g: number;
    proteinPer100g: number;
    carbsPer100g: number;
    fatPer100g: number;
    gramsPerPackage: number;
    pricePerPackage: number;
    pricePerKg: number;
    gramsInStock: number;
    /** The store section's number, as text ('1', '2', …), or null for none. */
    storeSection: string | null;
    sugarFibre?: StoredSugarFibre;
    createdAt: string;
    updatedAt: string;
}

/** A dish as the web backend stores it. */
export interface StoredDish {
    id: number;
    name: string;
    servings: number;
    ingredients: { ingredientId: number; grams: number }[];
    totalCalories: number;
    totalProtein: number;
    totalCarbs: number;
    totalFat: number;
    totalPrice: number;
    /** The dish's picture, and a new one waiting for the user's yes (#290). */
    image?: string | null;
    pendingImage?: string | null;
    createdAt: string;
    updatedAt: string;
}

/** A planned meal as the web backend stores it. */
export interface StoredMeal {
    entryId: string;
    dishId?: number;
    servingsEaten: number;
    consumedAt: string | null;
    tuning?: Record<string, number>;
    oneOff?: { name: string; calories: number; protein: number; carbs: number; fat: number; sugarFibre?: StoredSugarFibre };
    freshlyCooked?: true;
}

/** What a test starts the app with. Meals are keyed by days from today (0 = today). */
export interface SeedData {
    ingredients?: StoredIngredient[];
    dishes?: StoredDish[];
    mealsByDayOffset?: Record<number, Record<string, StoredMeal[]>>;
    /** The store sections' names, by number. */
    sectionNames?: Record<string, string>;
    /** Weigh-ins by days from today, with where they came from. */
    weighInsByDayOffset?: Record<number, { weight: number; source?: 'manual' | 'health' }>;
    /** Anything else, by its storage key; it wins over the rest. */
    storage?: Record<string, unknown>;
}

/** A profile, so the app opens on Start instead of the welcome screen. */
export const PROFILE = {
    name: 'Tester',
    weight: 80,
    height: 180,
    gender: 'male',
    birthday: '1990-01-01',
    goal: 'maintenance',
};

/**
 * An ingredient with simple values: 10 g protein, 10 g carbs, 1 g fat per 100 g.
 * @param id - Its id
 * @param name - Its name
 * @param caloriesPer100g - Its kcal in 100 g
 * @returns The stored ingredient
 */
export const ingredient = (id: number, name: string, caloriesPer100g: number): StoredIngredient => ({
    id, name, caloriesPer100g, proteinPer100g: 10, carbsPer100g: 10, fatPer100g: 1,
    gramsPerPackage: 500, pricePerPackage: 2, pricePerKg: 4, gramsInStock: 0, storeSection: null,
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
});

/**
 * A dish with its totals worked out from the given ingredients, as the app saves it.
 * @param id - Its id
 * @param name - Its name
 * @param servings - Portions the recipe yields
 * @param lines - Grams of each ingredient in the whole recipe
 * @param ingredients - The ingredients the lines use
 * @returns The stored dish
 */
export const dish = (
    id: number, name: string, servings: number,
    lines: { ingredientId: number; grams: number }[], ingredients: StoredIngredient[],
): StoredDish => {
    const totals = { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0, totalPrice: 0 };
    for (const line of lines) {
        const item = ingredients.find(candidate => candidate.id === line.ingredientId);
        if (!item) continue;
        const share = line.grams / 100;
        totals.totalCalories += item.caloriesPer100g * share;
        totals.totalProtein += item.proteinPer100g * share;
        totals.totalCarbs += item.carbsPer100g * share;
        totals.totalFat += item.fatPer100g * share;
        totals.totalPrice += (item.pricePerKg / 1000) * line.grams;
    }
    return { id, name, servings, ingredients: lines, ...totals, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
};

/** Pasta, sauce and mince, and a Bolognese for 4 made of them: 850 kcal a portion. */
export const PASTA = ingredient(1, 'Pasta', 350);
export const SAUCE = ingredient(2, 'Tomato sauce', 50);
export const MINCE = ingredient(3, 'Mince', 250);
export const BOLOGNESE = dish(100, 'Bolognese', 4,
    [{ ingredientId: 1, grams: 500 }, { ingredientId: 2, grams: 800 }, { ingredientId: 3, grams: 600 }],
    [PASTA, SAUCE, MINCE]);

/**
 * Lets the page's clock start at a moment and run on from there: a fixed one would stop the app's animations.
 * @param page - The page, before anything is opened
 * @param start - The moment in ms
 */
export const startClockAt = async (page: Page, start: number): Promise<void> => {
    await page.addInitScript(begin => {
        const RealDate = Date;
        const ahead = begin - RealDate.now();
        window.Date = class extends RealDate {
            constructor(...args: unknown[]) {
                super(...((args.length === 0 ? [RealDate.now() + ahead] : args) as [number]));
            }

            static now(): number {
                return RealDate.now() + ahead;
            }
        } as DateConstructor;
    }, start);
};

/**
 * Opens the app with the profile and the given data already stored. The data
 * is written once per tab, so a reload keeps what the app changed since.
 * @param page - The page
 * @param data - Ingredients, dishes and planned meals to start with
 */
export const openApp = async (page: Page, data: SeedData = {}): Promise<void> => {
    await page.addInitScript(([profile, seed]) => {
        if (sessionStorage.getItem('e2e-seeded')) return;
        sessionStorage.setItem('e2e-seeded', '1');
        localStorage.setItem('@fit_fuel_user_profile', JSON.stringify(profile));
        localStorage.setItem('@fit_fuel_ingredients', JSON.stringify(seed.ingredients ?? []));
        localStorage.setItem('@fit_fuel_dishes', JSON.stringify(seed.dishes ?? []));
        // Days from today, as the app names them: the local date, YYYY-MM-DD.
        const dayFromToday = (offset: number): string => {
            const date = new Date();
            date.setDate(date.getDate() + offset);
            return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        };
        const plans: Record<string, unknown> = {};
        for (const [offset, day] of Object.entries(seed.mealsByDayOffset ?? {})) {
            plans[dayFromToday(Number(offset))] = day;
        }
        localStorage.setItem('@fit_fuel_meal_plans', JSON.stringify(plans));
        if (seed.weighInsByDayOffset) {
            const weights: Record<string, unknown> = {};
            for (const [offset, weighIn] of Object.entries(seed.weighInsByDayOffset)) {
                weights[dayFromToday(Number(offset))] = { ...weighIn, timestamp: new Date().toISOString() };
            }
            localStorage.setItem('@fit_fuel_weight_history', JSON.stringify(weights));
        }
        if (seed.sectionNames) localStorage.setItem('@fit_fuel_setting_section_names', JSON.stringify(seed.sectionNames));
        // The introduction to the training plan is over, but where a test takes it back.
        localStorage.setItem('training_plan_intro', 'over');
        // So is the question which cards to show (#566).
        localStorage.setItem('@fit_fuel_setting_card_setup_seen', 'true');
        for (const [key, value] of Object.entries(seed.storage ?? {})) localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    }, [PROFILE, data] as const);
    await page.goto('/');
    await expect(page.getByTestId('screen-dashboard')).toBeVisible();
    // The loading screen fades away over the app after a short minimum; raw touches (a swipe) would land on it.
    await expect(page.getByTestId('startup-overlay')).toHaveCount(0);
};

/**
 * Waits until an element stops moving: a tab slides in, a dialog slides up.
 * Typing into a field that is still moving can be lost.
 * @param target - The element
 */
export const settled = async (target: Locator): Promise<void> => {
    await expect(target).toBeVisible();
    let last = '';
    await expect.poll(async () => {
        const box = await target.boundingBox();
        const now = box ? `${Math.round(box.x)},${Math.round(box.y)}` : 'none';
        const still = now === last;
        last = now;
        return still;
    }, { intervals: [150] }).toBe(true);
};

/**
 * Opens a tab through the bottom bar, and waits until its screen has slid in.
 * @param page - The page
 * @param tab - The tab's id: training, home, planner or dishes; ingredients for the pantry, or cart for the shopping list behind it
 * @param screen - The test id of the screen it shows
 */
export const openTab = async (page: Page, tab: string, screen: string): Promise<void> => {
    const target = page.getByTestId(screen);
    const isInPantry = tab === 'cart' || tab === 'ingredients';
    await page.getByTestId(`tab-${isInPantry ? 'pantry' : tab}`).click();
    if (isInPantry) {
        await expect.poll(async () => Math.round((await page.getByTestId('screen-pantry').boundingBox())?.x ?? -1)).toBe(0);
        if (tab === 'cart') await page.getByTestId('pantry-shopping').click();
    }
    await expect.poll(async () => Math.round((await target.boundingBox())?.x ?? -1)).toBe(0);
};

/**
 * Drags a finger sideways across an element, in small steps like a real swipe.
 * Touch events are sent by hand: Playwright's tap has no drag.
 * @param page - The page
 * @param target - The element to start on
 * @param distance - How far to drag, in pixels (negative: to the left)
 * @param options - Where to start, as a share of the element's width (default: the middle)
 * @param options.from - The share of the width the finger starts at
 * @param options.holdMs - How long the finger rests before it moves, as when taking hold of a grip
 */
export const swipe = async (page: Page, target: Locator, distance: number, options: { from?: number; holdMs?: number } = {}): Promise<void> => {
    const box = await target.boundingBox();
    if (!box) throw new Error('The element to swipe on is not on the screen.');
    const startX = box.x + box.width * (options.from ?? 0.5);
    // The middle of the part on the screen: a scrolling screen can be taller than the window.
    const viewportHeight = page.viewportSize()?.height ?? box.y + box.height;
    const top = Math.max(box.y, 0);
    const bottom = Math.min(box.y + box.height, viewportHeight);
    const y = (top + bottom) / 2;
    const steps = 12;
    const send = await fingerAt(page, startX, y);
    await send('touchstart', startX, y);
    if (options.holdMs) await page.waitForTimeout(options.holdMs);
    for (let step = 1; step <= steps; step++) {
        await send('touchmove', startX + (distance * step) / steps, y);
        await page.waitForTimeout(16);
    }
    await send('touchend', startX + distance, y);
};

/**
 * Swipes down from a point near an element's top, as when pulling a sheet down by its grip.
 * @param page - The page
 * @param target - The element to start on
 * @param distance - How far to move down, in pixels
 * @param fromTop - How far below the element's top the finger starts, in pixels
 */
export const swipeDown = async (page: Page, target: Locator, distance: number, fromTop = 12): Promise<void> => {
    const box = await target.boundingBox();
    if (!box) throw new Error('The element to swipe on is not on the screen.');
    const x = box.x + box.width / 2;
    const startY = box.y + fromTop;
    const steps = 12;
    const send = await fingerAt(page, x, startY);
    await send('touchstart', x, startY);
    for (let step = 1; step <= steps; step++) {
        await send('touchmove', x, startY + (distance * step) / steps);
        await page.waitForTimeout(16);
    }
    await send('touchend', x, startY + distance);
};

// A finger put down on whatever is at a point: returns a function sending its
// touch events, all to that element, as a browser does.
const fingerAt = async (page: Page, x: number, y: number) => {
    await page.evaluate(([pointX, pointY]) => {
        (window as unknown as { e2eTouchTarget: Element | null }).e2eTouchTarget = document.elementFromPoint(pointX, pointY);
    }, [x, y] as const);
    // A plain event carrying the touch lists: WebKit outside iOS has no Touch constructor.
    // Returns whether the page let the browser handle the event (false: cancelled, no scrolling).
    return (type: string, touchX: number, touchY: number) => page.evaluate(([eventType, clientX, clientY]) => {
        const element = (window as unknown as { e2eTouchTarget: Element | null }).e2eTouchTarget;
        if (!element) return true;
        const touch = { identifier: 1, target: element, clientX, clientY, pageX: clientX, pageY: clientY, screenX: clientX, screenY: clientY, force: 1 };
        const touches = eventType === 'touchend' ? [] : [touch];
        const event = new Event(eventType, { bubbles: true, cancelable: true, composed: true });
        Object.defineProperty(event, 'touches', { value: touches });
        Object.defineProperty(event, 'targetTouches', { value: touches });
        Object.defineProperty(event, 'changedTouches', { value: [touch] });
        return element.dispatchEvent(event);
    }, [type, touchX, touchY] as const);
};

/**
 * Holds a finger on an element until it counts as a long press, then drags it
 * up or down and lets go, as when moving a row to another place.
 * @param page - The page
 * @param target - The element to hold
 * @param distance - How far to drag, in pixels (negative: up)
 * @param midway - Runs halfway through the drag, with the finger still down
 * @returns Whether the page cancelled every finger move, so the browser could not scroll
 */
export const longPressDrag = async (
    page: Page, target: Locator, distance: number, midway?: () => Promise<void>,
): Promise<boolean> => {
    // A finger only reaches what is in sight: an earlier tap may have scrolled the page past it.
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    if (!box) throw new Error('The element to hold is not on the screen.');
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const steps = 12;
    const send = await fingerAt(page, x, y);
    await send('touchstart', x, y);
    // Longer than a long press (500 ms), then a moment for the list to fold up.
    await page.waitForTimeout(800);
    let movesCancelled = true;
    for (let step = 1; step <= steps; step++) {
        const handledByBrowser = await send('touchmove', x, y + (distance * step) / steps);
        if (handledByBrowser) movesCancelled = false;
        await page.waitForTimeout(30);
        if (step === steps / 2 && midway) await midway();
    }
    await send('touchend', x, y + distance);
    return movesCancelled;
};

/**
 * A day from today as the app's date key, worked out in the browser, whose
 * time zone may differ from the test runner's.
 * @param page - The page
 * @param offset - Days from today
 * @returns The date, YYYY-MM-DD in the browser's local time
 */
export const dayKey = (page: Page, offset: number): Promise<string> => page.evaluate(days => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}, offset);

/**
 * What the app has stored under a key, read from the page's IndexedDB (ADR 0056).
 * @param page - The page, with the app open
 * @param key - The storage key, e.g. '@fit_fuel_meal_plans'
 * @returns The parsed value, or null
 */
export const stored = async <T = unknown>(page: Page, key: string): Promise<T | null> => {
    const text = (await storedEntries(page))[key];
    return text === undefined ? null : (JSON.parse(text) as T);
};

/**
 * Everything the app has stored.
 * @param page - The page, with the app open
 * @returns The text of each key
 */
export const storedEntries = (page: Page): Promise<Record<string, string>> => page.evaluate(() => new Promise((resolve, reject) => {
    const opening = indexedDB.open('fitfuel');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
        const store = opening.result.transaction('entries').objectStore('entries');
        const keys = store.getAllKeys();
        const values = store.getAll();
        store.transaction.oncomplete = () => {
            opening.result.close();
            resolve(Object.fromEntries(keys.result.map((key, index) => [String(key), String(values.result[index])])));
        };
    };
}));

/**
 * Stores a value as another tab of the app would, telling the open one. What is
 * on screen changes when it next loads.
 * @param page - The page, with the app open
 * @param key - The storage key
 * @param value - The value to store
 * @returns When it is stored
 */
export const store = (page: Page, key: string, value: unknown): Promise<void> => page.evaluate(([name, text]) => new Promise((resolve, reject) => {
    const opening = indexedDB.open('fitfuel');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
        const transaction = opening.result.transaction('entries', 'readwrite');
        transaction.objectStore('entries').put(text, name);
        transaction.oncomplete = () => {
            opening.result.close();
            const tabs = new BroadcastChannel('fitfuel-entries');
            tabs.postMessage([[name, text]]);
            tabs.close();
            resolve();
        };
    };
}), [key, JSON.stringify(value)] as const);

/**
 * The height this device has shown of a tree that `phone` planted on 1 December 2026: what it grew since then is played (ADR 0080).
 * @param heightCm - The height in centimetres
 * @returns The entry to start the app with
 */
export const shownBefore = (heightCm: number): Record<string, unknown> => ({ '@app_tree_shown': { planting: 'phone_2026-12-01T08:00:00.000Z', heightCm } });

/**
 * Opens a card's own settings on the page with Start's cards.
 * @param page - The page, on Settings → Start page
 * @param card - The card
 */
export const openCardSheet = async (page: Page, card: string): Promise<void> => {
    await page.getByTestId(`home-card-open-${card}`).click();
    await settled(page.getByTestId('home-card-sheet-close'));
};

/**
 * Closes a card's own settings.
 * @param page - The page with the sheet open
 */
export const closeCardSheet = async (page: Page): Promise<void> => {
    await page.getByTestId('home-card-sheet-close').click();
    await expect(page.getByTestId('home-card-sheet')).toHaveCount(0);
};

/**
 * Shows a card large on Start that the user fills in, by its settings instead of dragging it (#565).
 * @param page - The page, on Settings → Start page
 * @param card - A passive card
 */
export const makeCardActive = async (page: Page, card: string): Promise<void> => {
    await openCardSheet(page, card);
    await page.getByTestId('home-card-switch-group').click();
    await closeCardSheet(page);
    await page.getByTestId(`home-card-full-${card}`).click();
};
