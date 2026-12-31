import type { AlcoholDrink, LoggedDrink } from '@core/utils/alcohol';
import { useTranslations } from '@i18n/useTranslations';
import strings from './AlcoholCard.i18n';

/**
 * Puts a day's drinks into words: "2 beers, 1 wine".
 * @returns The function that does
 */
export const useDrinksText = (): ((drinks: readonly LoggedDrink[]) => string) => {
    const { t } = useTranslations(strings);
    return drinks => {
        const countOf = (...kinds: AlcoholDrink[]): number => drinks.filter(({ drink }) => kinds.includes(drink)).length;
        const beers = countOf('beerSmall', 'beerLarge');
        const wines = countOf('wine');
        const shots = countOf('spirits');
        const parts = [
            ...(beers > 0 ? [t('beers', { count: beers })] : []),
            ...(wines > 0 ? [t('wines', { count: wines })] : []),
            ...(shots > 0 ? [t('shots', { count: shots })] : []),
        ];
        return t('today', { drinks: parts.join(', ') });
    };
};
