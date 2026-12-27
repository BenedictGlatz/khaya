/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MUSCLES, STRETCH_AREAS } from '@core/training';
import type { BodyPart, Exercise, Muscle, SetsStatus, StretchArea } from '@core/training';
import Card from '@shared/Card';
import { ChevronDownIcon, ChevronRightIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTrainingWords } from '../useTrainingWords';
import ExercisePicture from '../ExercisePicture';
import CountBadge from './CountBadge';
import ExerciseLine from './ExerciseLine';
import type { ExercisePicking } from './ExerciseLine';
import { placeOf, sectionsOf } from './exercisePlaces';
import type { SectionKey } from './exercisePlaces';
import strings from './ExerciseBrowser.i18n';

/** Props of {@link ExerciseSections}. */
export interface ExerciseSectionsProps {
    /** The exercises of one tile. */
    exercises: readonly Exercise[];
    /** Opens every heading, for what a search found. */
    isSearching: boolean;
    /** How well the plan trains each part of the body: then each heading of a muscle has its picture in that colour. */
    statusOf?: ReadonlyMap<BodyPart, SetsStatus>;
    picking?: ExercisePicking;
    onOpen?: (exercise: Exercise) => void;
}

const isMuscle = (key: SectionKey): key is Muscle => (MUSCLES as readonly string[]).includes(key);
const isStretchArea = (key: SectionKey, sport: string | undefined): key is StretchArea => sport === 'stretching' && (STRETCH_AREAS as readonly string[]).includes(key);

/**
 * The exercises behind a tile, by muscle or by what they stretch: a heading opens and closes its own, the first is open.
 * @param props - Component props, see {@link ExerciseSectionsProps}
 * @returns The cards
 */
const ExerciseSections = ({ exercises, isSearching, statusOf, picking, onOpen }: ExerciseSectionsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const words = useTrainingWords();
    // The headings turned from how they start: the first open, the others closed.
    const [turned, setTurned] = useState<readonly SectionKey[]>([]);
    const sections = sectionsOf(exercises);

    const nameOf = (key: Exclude<SectionKey, 'all'>): string => {
        if (key === 'more') return t('stretch_more');
        return isStretchArea(key, exercises[0]?.sport) ? t(`stretch_${key}`) : words.muscle(key as Muscle);
    };
    const toggle = (key: SectionKey): void => setTurned(turned.includes(key) ? turned.filter(other => other !== key) : [...turned, key]);

    return (
        <View style={styles.sections}>
            {sections.map(({ key, exercises: inSection }, index) => {
                const [first] = inSection;
                const isOpen = isSearching || key === 'all' || (index === 0) !== turned.includes(key);
                const planned = picking ? inSection.reduce((sum, exercise) => sum + picking.timesPlanned(exercise), 0) : 0;
                return (
                    <Card key={key} style={styles.card} testID={`exercise-section-${key}`}>
                        {key === 'all' ? null : (
                            <Pressable style={[styles.heading, isOpen ? styles.headingOpen : null]} onPress={() => toggle(key)} disabled={isSearching} accessibilityRole="button" aria-expanded={isOpen} testID={`exercise-heading-${key}`}>
                                {statusOf && first && isMuscle(key) ? <ExercisePicture place={placeOf(first)} shape="heading" statusOf={statusOf} muscle={key} /> : null}
                                <Text style={styles.title}>{nameOf(key)}</Text>
                                {planned > 0 ? <CountBadge count={planned} /> : null}
                                <Text style={styles.count}>{inSection.length}</Text>
                                {isOpen ? <ChevronDownIcon color={colors.textMuted} size={20} strokeWidth={2.6} /> : <ChevronRightIcon color={colors.textMuted} size={20} strokeWidth={2.6} />}
                            </Pressable>
                        )}
                        {isOpen ? (
                            <View style={styles.list}>
                                {inSection.map((exercise, place) => <ExerciseLine key={exercise.id} exercise={exercise} isFirst={place === 0} picking={picking} onOpen={onOpen} />)}
                            </View>
                        ) : null}
                    </Card>
                );
            })}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    sections: { gap: 10 },
    card: { padding: 0, overflow: 'hidden' },
    heading: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16, paddingRight: 14 },
    headingOpen: { backgroundColor: colors.surfaceLight },
    title: { ...TEXT.section, fontSize: 20, flexShrink: 1, color: colors.text },
    count: { ...TEXT.link, fontSize: 14, marginLeft: 'auto', color: colors.textSecondary },
    list: { paddingHorizontal: 16, paddingVertical: 2 },
});

export default ExerciseSections;
