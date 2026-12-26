import { useTranslations } from '@i18n/useTranslations';
import { useTrainingWords } from '../useTrainingWords';
import { sportOfPlace } from './exercisePlaces';
import type { ExercisePlace } from './exercisePlaces';
import strings from './ExerciseBrowser.i18n';

/**
 * The names of the tiles the exercises are behind.
 * @returns Names a place in the language of the app
 */
export const usePlaceName = (): ((place: ExercisePlace) => string) => {
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    return place => {
        if (place === 'other') return words.group('other');
        const sport = sportOfPlace(place);
        return sport === 'strength' ? t(`area_${place as Exclude<ExercisePlace, 'other' | `sport:${string}`>}`) : words.sport(sport);
    };
};
