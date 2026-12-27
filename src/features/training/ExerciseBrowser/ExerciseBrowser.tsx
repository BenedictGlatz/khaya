/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BodyPart, Exercise, SetsStatus } from '@core/training';
import { matchesSearch } from '@core/utils/search';
import Card from '@shared/Card';
import SearchField from '@shared/SearchField';
import SectionHeader from '@shared/SectionHeader';
import { PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_RADIUS, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import { MUSCLE_AREAS } from '../MuscleThumb';
import type { MuscleArea } from '../MuscleThumb';
import { useTrainingWords } from '../useTrainingWords';
import ExerciseLine from './ExerciseLine';
import type { ExercisePicking } from './ExerciseLine';
import ExerciseSections from './ExerciseSections';
import ExerciseTile from './ExerciseTile';
import { needsOf, otherPlaces, placeOf } from './exercisePlaces';
import type { ExercisePlace } from './exercisePlaces';
import { usePlaceName } from './usePlaceName';
import strings from './ExerciseBrowser.i18n';

const COLUMNS = 3;

/** Props of {@link ExerciseBrowser}. */
export interface ExerciseBrowserProps {
    catalogue: readonly Exercise[];
    /** The open tile, or null for all tiles; the page names it in its title. */
    place: ExercisePlace | null;
    onPlace: (place: ExercisePlace) => void;
    /** Makes an exercise of a sport that is not there yet. */
    onNewSport: () => void;
    /** Adds exercises to a training; left out, a tap opens an exercise with `onOpen`. */
    picking?: ExercisePicking;
    /** How well the plan trains each part of the body: the tiles are coloured by it, and those that still need something come first. */
    statusOf?: ReadonlyMap<BodyPart, SetsStatus>;
    onOpen?: (exercise: Exercise) => void;
}

/**
 * All exercises to look through: a search, a tile for each part of the body and each sport, and behind a tile its exercises
 * by muscle. The search looks everywhere, behind a tile only there.
 * @param props - Component props, see {@link ExerciseBrowserProps}
 * @returns The content of the page, to be put into its scroll view
 */
const ExerciseBrowser = ({ catalogue, place, onPlace, onNewSport, picking, statusOf, onOpen }: ExerciseBrowserProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const words = useTrainingWords();
    const nameOf = usePlaceName();
    const [search, setSearch] = useState('');
    // Another tile starts with an empty search.
    const [searchedPlace, setSearchedPlace] = useState(place);
    if (searchedPlace !== place) {
        setSearchedPlace(place);
        setSearch('');
    }

    const isSearching = search.trim() !== '';
    const behind = (of: ExercisePlace): Exercise[] => catalogue.filter(exercise => placeOf(exercise) === of);
    const found = (place ? behind(place) : catalogue).filter(exercise => matchesSearch(exercise.name, search));

    // Rows of three in columns of the same width, whatever padding a tile has; what is missing in the last row stays empty.
    const renderGrid = (tiles: readonly ReactElement[]): ReactElement[] =>
        Array.from({ length: Math.ceil(tiles.length / COLUMNS) }, (_, row) => {
            const inRow = tiles.slice(row * COLUMNS, (row + 1) * COLUMNS);
            return (
                <View key={row} style={styles.tiles}>
                    {Array.from({ length: COLUMNS }, (_column, column) => <View key={column} style={styles.column}>{inRow[column]}</View>)}
                </View>
            );
        });
    const renderTile = (of: ExercisePlace, needs?: readonly BodyPart[]): ReactElement => {
        const exercises = behind(of);
        const planned = picking ? exercises.reduce((sum, exercise) => sum + picking.timesPlanned(exercise), 0) : 0;
        return <ExerciseTile key={of} place={of} name={nameOf(of)} count={exercises.length} planned={planned} plannedLabel={t('planned', { count: planned })} statusOf={needs ? statusOf : undefined} needs={needs} onPress={() => onPlace(of)} />;
    };
    const renderAreas = (title: string, areas: readonly MuscleArea[]): ReactElement | null => (areas.length === 0 ? null : (
        <View style={styles.section}>
            <SectionHeader title={title} />
            {renderGrid(areas.map(area => renderTile(area, statusOf && needsOf(area, statusOf))))}
        </View>
    ));
    const needsSets = (area: MuscleArea): boolean => statusOf !== undefined && needsOf(area, statusOf).length > 0;
    const renderContent = (): ReactElement => {
        if (found.length === 0) return <Text style={styles.noMatch}>{t('noMatch')}</Text>;
        if (place) return <ExerciseSections key={place} exercises={found} isSearching={isSearching} statusOf={statusOf} picking={picking} onOpen={onOpen} />;
        if (isSearching) {
            return (
                <Card style={styles.found}>
                    {found.map((exercise, index) => <ExerciseLine key={exercise.id} exercise={exercise} placeName={nameOf(placeOf(exercise))} statusOf={statusOf} isFirst={index === 0} picking={picking} onOpen={onOpen} />)}
                </Card>
            );
        }
        const newSport = (
            <Pressable key="new" style={styles.newSport} onPress={onNewSport} accessibilityRole="button" accessibilityLabel={t('newSportLabel')} testID="exercise-new-sport">
                <PlusIcon color={colors.primaryText} size={26} strokeWidth={2.6} />
                <Text style={styles.newSportText}>{t('newSport')}</Text>
            </Pressable>
        );
        return (
            <>
                {renderAreas(t('stillMissing'), MUSCLE_AREAS.filter(needsSets))}
                {renderAreas(statusOf ? t('enough') : words.sport('strength'), MUSCLE_AREAS.filter(area => !needsSets(area)))}
                <View style={styles.section}>
                    <SectionHeader title={t('otherSports')} />
                    {renderGrid([...otherPlaces(catalogue, language).map(other => renderTile(other)), newSport])}
                </View>
            </>
        );
    };

    return (
        <View style={styles.container}>
            <SearchField isLarge value={search} onChangeText={setSearch} placeholder={place ? t('searchIn', { place: nameOf(place) }) : t('searchAll')} testID="exercise-search" />
            {renderContent()}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: { gap: 14 },
    section: { gap: 10 },
    tiles: { flexDirection: 'row', gap: 10 },
    column: { flex: 1 },
    newSport: { flexGrow: 1, minHeight: 124, borderRadius: LIST_ITEM_RADIUS, borderWidth: SMALL_EDGE_WIDTH, borderStyle: 'dashed', borderColor: colors.textMuted, alignItems: 'center', justifyContent: 'center', gap: 8 },
    newSportText: { ...TEXT.link, color: colors.primaryText },
    found: { paddingHorizontal: 16, paddingVertical: 2 },
    noMatch: { ...TEXT.secondary, color: colors.textSecondary, textAlign: 'center', padding: 32 },
});

export default ExerciseBrowser;
