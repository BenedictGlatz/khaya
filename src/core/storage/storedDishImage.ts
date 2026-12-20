import { validateDishImage } from '@core/dishImage';
import { createLogger } from '@core/logger';

const logger = createLogger('Storage:dishImage');

/**
 * The picture a dish is saved with (#288): checked once more on the way in, so
 * nothing but a valid, rewritten picture ever reaches storage. An invalid one
 * is saved as none and logged, rather than failing the whole dish.
 * @param image - The picture to save, null for none
 * @returns The picture as stored, or null
 */
export const storedDishImage = (image: string | null | undefined): string | null => {
    if (image === null || image === undefined) return null;
    const check = validateDishImage(image);
    if (check.ok) return check.svg;
    logger.warn('Dish picture refused, saved without one:', check.errors.join(' '));
    return null;
};
