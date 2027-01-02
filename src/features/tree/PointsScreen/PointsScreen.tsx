/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { sumParts } from '@core/score';
import type { ISODate } from '@core/storage/types';
import { MAX_POINTS_PER_DAY } from '@core/tree';
import { monthOf, monthsFrom } from '@core/utils/months';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import BackButton from '@shared/BackButton';
import BottomBarSpace from '@shared/BottomBarSpace';
import Button from '@shared/Button';
import ScreenHeader from '@shared/ScreenHeader';
import SectionHeader from '@shared/SectionHeader';
import TopFade from '@shared/TopFade';
import { useToday } from '@shared/useToday';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';
import PointsMonth from '../PointsMonth';
import { PointsHelp } from '../PointsPyramid';
import PointsSum from '../PointsSum';
import { usePoints } from './usePoints';
import { usePointsWords } from './usePointsWords';

/**
 * The points the days earned for the tree (#563): a month with a bar for each day, and where the points of
 * the chosen day and of the month come from.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const PointsScreen = ({ navigation }: RootScreenProps<'Points'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const words = usePointsWords();
    const today = useToday();
    const { plantedOn, pointsOn, parts, reasonOn, waiting } = usePoints();
    const [month, setMonth] = useState<ISODate>(() => monthOf(today));
    const [selected, setSelected] = useState<ISODate>(today);
    // Only days that kept their parts, so that points and parts speak of the same days.
    const keptDays = Object.keys(parts).filter(date => monthOf(date) === month);
    const partsOfMonth = keptDays.map(date => parts[date] ?? []);
    const sumOf = (dates: readonly ISODate[]): number => dates.reduce((sum, date) => sum + pointsOn(date), 0);
    return (
        <SafeAreaView edges={TAB_SCREEN_EDGES} testID="screen-points" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <ScreenHeader title={words.t('title')} leading={<BackButton onPress={() => navigation.goBack()} testID="points-back" />}>
                    {parts[today] ? <PointsHelp place="header" /> : null}
                </ScreenHeader>
                <Button
                    title={waiting > 0 ? words.t('water', { count: waiting }) : words.t('openTree')} variant={waiting > 0 ? 'primary' : 'secondary'}
                    onPress={() => navigation.navigate('Tree', undefined, { pop: true })} testID="points-open-tree"
                />
                <PointsMonth
                    month={month} today={today} pointsOn={pointsOn} selected={selected} onSelect={setSelected}
                    onPrevious={plantedOn && month > monthOf(plantedOn) ? () => setMonth(monthsFrom(month, -1)) : undefined}
                    onNext={month < monthOf(today) ? () => setMonth(monthsFrom(month, 1)) : undefined}
                />
                <View>
                    <SectionHeader title={selected === today ? words.t('today') : words.day(selected)} />
                    <PointsSum points={pointsOn(selected)} most={MAX_POINTS_PER_DAY} parts={parts[selected] ?? null} reason={reasonOn(selected)} testID="points-day" />
                </View>
                {partsOfMonth.length > 1 ? (
                    <View>
                        <SectionHeader title={words.month(month)} />
                        <PointsSum points={sumOf(keptDays)} most={keptDays.length * MAX_POINTS_PER_DAY} parts={sumParts(partsOfMonth)} testID="points-month-sum" />
                    </View>
                ) : null}
            </ScrollView>
            <BottomBarSpace />
            <TopFade />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: { flex: 1, paddingTop: TOP_FADE_HEIGHT, backgroundColor: colors.background },
    content: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 24 + ASSISTANT_ROOM, gap: SECTION_GAP },
});

export default PointsScreen;
