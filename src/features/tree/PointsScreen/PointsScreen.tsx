/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { monthOf, monthsFrom } from '@core/utils/months';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import BackButton from '@shared/BackButton';
import BottomBarSpace from '@shared/BottomBarSpace';
import ScreenHeader from '@shared/ScreenHeader';
import SectionHeader from '@shared/SectionHeader';
import TopFade from '@shared/TopFade';
import { useToday } from '@shared/useToday';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';
import PointsDay from '../PointsDay';
import PointsMonth from '../PointsMonth';
import { usePoints } from './usePoints';
import { usePointsWords } from './usePointsWords';

/**
 * The points the days earned for the tree (#563): a month with a bar for each day, and where the points of the chosen day come from.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const PointsScreen = ({ navigation }: RootScreenProps<'Points'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const words = usePointsWords();
    const today = useToday();
    const { plantedOn, pointsOn, scores } = usePoints();
    const [month, setMonth] = useState<ISODate>(() => monthOf(today));
    const [selected, setSelected] = useState<ISODate>(today);
    return (
        <SafeAreaView edges={TAB_SCREEN_EDGES} testID="screen-points" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <ScreenHeader title={words.t('title')} leading={<BackButton onPress={() => navigation.goBack()} testID="points-back" />} />
                <PointsMonth
                    month={month} today={today} pointsOn={pointsOn} selected={selected} onSelect={setSelected}
                    onPrevious={plantedOn && month > monthOf(plantedOn) ? () => setMonth(monthsFrom(month, -1)) : undefined}
                    onNext={month < monthOf(today) ? () => setMonth(monthsFrom(month, 1)) : undefined}
                />
                <View>
                    <SectionHeader title={selected === today ? words.t('today') : words.day(selected)} />
                    <PointsDay points={pointsOn(selected)} score={scores[selected]} />
                </View>
            </ScrollView>
            <BottomBarSpace />
            <TopFade />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: { flex: 1, paddingTop: TOP_FADE_HEIGHT, backgroundColor: colors.background },
    content: { paddingHorizontal: PAGE_PADDING, paddingTop: 16, paddingBottom: 24, gap: SECTION_GAP },
});

export default PointsScreen;
