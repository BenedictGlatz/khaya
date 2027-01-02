import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StatusBar, StyleSheet } from 'react-native';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { buildCatalogue } from '@core/training';
import type { Exercise, StoredExercise } from '@core/training';
import { confirmAlert, messageAlert } from '@core/utils/confirmAlert';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import BackButton from '@shared/BackButton';
import BottomBarSpace from '@shared/BottomBarSpace';
import IconButton from '@shared/IconButton';
import PageSheet from '@shared/PageSheet';
import ScreenHeader from '@shared/ScreenHeader';
import TopFade from '@shared/TopFade';
import { PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import { PAGE_PADDING } from '@theme/surfaces';
import ExerciseBrowser, { placeOf, sportOfPlace, usePlaceName } from '../ExerciseBrowser';
import type { ExercisePlace } from '../ExerciseBrowser';
import ExerciseForm from '../ExerciseForm';
import { useTraining } from '../useTraining';
import strings from './ExercisesScreen.i18n';

/** What the form shows. */
interface FormContent {
    /** The exercise to change, or null for a new one. */
    exercise: Exercise | null;
    /** The sport a new one starts with, empty for one still to be named. */
    sport: string;
    /** Another each time it opens, so that it starts afresh. */
    key: number;
}

/**
 * All exercises, opened from the Training tab: tiles for the muscles and sports, behind them their exercises. A tap opens one to
 * change it and to see how it went, + makes a new one.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const ExercisesScreen = ({ navigation }: RootScreenProps<'Exercises'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t, language } = useTranslations(strings);
    const nameOf = usePlaceName();
    const training = useTraining();
    const { catalogue } = training;
    const [chosenPlace, setPlace] = useState<ExercisePlace | null>(null);
    // A sport is gone with its last exercise.
    const place = catalogue.some(exercise => placeOf(exercise) === chosenPlace) ? chosenPlace : null;
    // It stays while the form slides away, so its content does not vanish mid-slide.
    const [form, setForm] = useState<FormContent>({ exercise: null, sport: '', key: 0 });
    const [isFormOpen, setIsFormOpen] = useState(false);
    // As it is stored now, since a change is saved while the form is open.
    const edited = form.exercise && (catalogue.find(({ id }) => id === form.exercise?.id) ?? form.exercise);

    const openForm = (exercise: Exercise | null, sport: string): void => {
        setForm({ exercise, sport, key: form.key + 1 });
        setIsFormOpen(true);
    };
    const orWarn = async (change: Promise<boolean>): Promise<boolean> => {
        const saved = await change;
        if (!saved) messageAlert(t('common:error'), t('errorSave'), 'warning');
        return saved;
    };
    const save = async (stored: StoredExercise): Promise<void> => {
        if (!(await orWarn(training.storeExercise(stored))) || form.exercise) return;
        // Shows the new one where it belongs.
        const made = buildCatalogue([stored], id => id, language).find(({ id }) => id === stored.id);
        if (made) setPlace(placeOf(made));
        setIsFormOpen(false);
    };
    const remove = async (exercise: Exercise): Promise<void> => {
        const removed = exercise.origin === 'own' ? training.removeExercise(exercise.id) : training.resetExercise(exercise.id);
        if (await orWarn(removed)) setIsFormOpen(false);
    };
    // Only an own exercise is lost for good; the library's can be changed again.
    const askToRemove = (exercise: Exercise): void => {
        if (exercise.origin !== 'own') void remove(exercise);
        else confirmAlert(t('deleteTitle'), t('deleteMessage', { name: exercise.name }), () => { void remove(exercise); }, undefined, { icon: 'trash' });
    };

    return (
        <SafeAreaView edges={TAB_SCREEN_EDGES} testID="screen-exercises" style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            {/* Another tile starts at its top. */}
            <ScrollView key={place ?? 'all'} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <ScreenHeader
                    title={place ? nameOf(place) : t('title')}
                    titleTestID="exercises-title"
                    leading={<BackButton onPress={() => (place ? setPlace(null) : navigation.goBack())} testID="exercises-back" />}
                >
                    <IconButton onPress={() => openForm(null, sportOfPlace(place ?? 'other'))} accessibilityLabel={t('add')} testID="exercise-add">
                        <PlusIcon color={colors.text} size={20} strokeWidth={2.6} />
                    </IconButton>
                </ScreenHeader>
                <ExerciseBrowser catalogue={catalogue} place={place} onPlace={setPlace} onNewSport={() => openForm(null, '')} onOpen={exercise => openForm(exercise, exercise.sport)} />
            </ScrollView>
            <BottomBarSpace />
            <PageSheet visible={isFormOpen} onClose={() => setIsFormOpen(false)}>
                <ExerciseForm
                    key={form.key}
                    exercise={edited}
                    catalogue={catalogue}
                    initialSport={form.sport}
                    workouts={training.workouts}
                    onSave={save}
                    onRemove={edited && edited.origin !== 'library' ? () => askToRemove(edited) : undefined}
                    onClose={() => setIsFormOpen(false)}
                />
            </PageSheet>
            <TopFade />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: { flex: 1, paddingTop: TOP_FADE_HEIGHT },
    content: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 24 + ASSISTANT_ROOM, gap: 16 },
});

export default ExercisesScreen;
