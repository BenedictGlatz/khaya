/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported (ADR 0009). */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Linking, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { aimsOf, isOptionalPart, statusOfSets, weeklySets } from '@core/training';
import type { BodyPart, Muscle, MuscleShares } from '@core/training';
import { messageAlert } from '@core/utils/confirmAlert';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import BackButton from '@shared/BackButton';
import BottomBarSpace from '@shared/BottomBarSpace';
import Card from '@shared/Card';
import ScreenHeader from '@shared/ScreenHeader';
import { STUDY_SOURCES } from '@shared/StudyNote';
import type { StudySource } from '@shared/StudyNote';
import TopFade from '@shared/TopFade';
import { useSettingInfo } from '@shared/useSettingInfo';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import EnduranceCard from '../EnduranceCard';
import EnduranceOverview from '../EnduranceOverview';
import MuscleSheet from '../MuscleSheet';
import StatusLegend from '../StatusLegend';
import { useEndurance } from '../useEndurance';
import { useTraining } from '../useTraining';
import PartDetails from './PartDetails';
import PartRow from './PartRow';
import strings from './WeeklySetsScreen.i18n';

/**
 * How many sets each body part gets in a week of the plan, opened from the figure on the Training tab. A tap on a part shows its
 * muscles and whether it is a weak or a strong point, a tap on a muscle where its sets come from.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const WeeklySetsScreen = ({ navigation }: RootScreenProps<'WeeklySets'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { studies } = useSettingInfo();
    const training = useTraining();
    const { active, level, focuses, exerciseById } = training;
    const [openPart, setOpenPart] = useState<BodyPart | null>(null);
    // The muscle stays while its sheet slides away, so its content does not vanish mid-slide.
    const [muscle, setMuscle] = useState<Muscle>('chest');
    const [isMuscleOpen, setIsMuscleOpen] = useState(false);

    const endurance = useEndurance(active, exerciseById);
    const isEnduranceOnly = endurance.focus === 'endurance';
    const openMuscle = (next: Muscle): void => {
        setMuscle(next);
        setIsMuscleOpen(true);
    };
    const musclesOf = (id: string): MuscleShares => exerciseById.get(id)?.muscles ?? {};
    // The optional ones, which only have a number, come last.
    const parts = (active && !isEnduranceOnly ? weeklySets(active, musclesOf) : []).sort((a, b) => Number(isOptionalPart(a.part)) - Number(isOptionalPart(b.part)));
    // One source each: the study covers trained people, whose range is the advanced one; the ranges below are Nippard's.
    const isTrainedRange = level === null || level === 'advanced';
    const rangeSources = STUDY_SOURCES.weeklySets.filter(source => Boolean(source.trainedOnly) === isTrainedRange);
    const minimumSources = STUDY_SOURCES[isTrainedRange ? 'minimumSetsAdvanced' : 'minimumSets'];

    const orWarn = async (change: Promise<boolean>): Promise<boolean> => {
        const saved = await change;
        if (!saved) messageAlert(t('common:error'), t('errorSave'), 'warning');
        return saved;
    };
    const renderSources = (label: string, links: readonly StudySource[], testID: string): ReactElement => (
        <View style={styles.sources} testID={testID}>
            <Text style={styles.sourceLabel}>{label}</Text>
            {links.map(source => (
                <Text key={source.url} style={styles.link} onPress={() => { void Linking.openURL(source.url); }} accessibilityRole="link">{source.name}</Text>
            ))}
        </View>
    );

    return (
        <SafeAreaView edges={TAB_SCREEN_EDGES} testID="screen-weekly-sets" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <ScreenHeader title={t(isEnduranceOnly ? 'titleEndurance' : 'title')} leading={<BackButton onPress={() => navigation.goBack()} testID="weekly-sets-leave" />} />
                {endurance.week && isEnduranceOnly ? <EnduranceOverview week={endurance.week} loads={endurance.loads} onOpenMuscle={openMuscle} /> : null}
                {isEnduranceOnly ? null : <StatusLegend isRow shown={parts.map(count => statusOfSets(count, aimsOf(count.part, level, focuses[count.part])))} />}
                {endurance.week && !isEnduranceOnly ? <EnduranceCard isOnPage week={endurance.week} /> : null}
                {parts.length > 0 ? (
                    <Card style={styles.card} testID="weekly-sets">
                        {parts.map((count, index) => {
                            const { part } = count;
                            const focus = focuses[part];
                            const aims = aimsOf(part, level, focus);
                            return (
                                <View key={part} style={index > 0 ? styles.divided : null}>
                                    <PartRow count={count} aims={aims} focus={focus} isOpen={openPart === part} load={endurance.loadOf.get(part)} onOpenMuscle={openMuscle} onToggle={() => setOpenPart(openPart === part ? null : part)}>
                                        {aims ? (
                                            <PartDetails
                                                count={count}
                                                aims={aims}
                                                focus={focus}
                                                onFocus={next => { void orWarn(training.setFocus(part, next)); }}
                                                onOpenMuscle={openMuscle}
                                            />
                                        ) : null}
                                    </PartRow>
                                </View>
                            );
                        })}
                    </Card>
                ) : null}
                {training.loaded && !level && !isEnduranceOnly ? (
                    <Text style={styles.link} onPress={() => navigation.navigate('ProfileSetup')} accessibilityRole="link" testID="best-range-profile">{t('enterExperience')}</Text>
                ) : null}
                {studies && !isEnduranceOnly ? (
                    <View>
                        {renderSources(t('rangeSource'), rangeSources, 'best-range-source')}
                        {renderSources(t('minimumSource'), minimumSources, 'minimum-source')}
                    </View>
                ) : null}
            </ScrollView>
            <BottomBarSpace />
            {active ? (
                <MuscleSheet
                    visible={isMuscleOpen}
                    muscle={muscle}
                    split={active}
                    catalogue={training.catalogue}
                    onChange={change => { void orWarn(training.changePlan(change)); }}
                    onClose={() => setIsMuscleOpen(false)}
                />
            ) : null}
            <TopFade />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: { flex: 1, paddingTop: TOP_FADE_HEIGHT, backgroundColor: colors.background },
    content: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 24 + ASSISTANT_ROOM, gap: 16 },
    card: { paddingHorizontal: 16, paddingVertical: 2 },
    divided: { borderTopWidth: 1.5, borderTopColor: colors.line },
    sources: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 },
    sourceLabel: { ...TEXT.label, color: colors.textMuted, paddingVertical: 6 },
    link: { ...TEXT.label, color: colors.primaryText, textDecorationLine: 'underline', paddingVertical: 6 },
});

export default WeeklySetsScreen;
