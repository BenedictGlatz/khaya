/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { View, StyleSheet, ScrollView, StatusBar, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useToday } from '@shared/useToday';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { LIST_ITEM_GAP, PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { toWeekStartDay } from '@core/utils/dates';
import type { RootScreenProps } from '@navigation/types';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import PassiveCard from '@features/dashboard/PassiveCard';
import PhaseWeightCard from '@features/dashboard/PhaseWeightCard';
import TodayCard, { useTodayNutrition } from '@features/dashboard/TodayCard';
import SelfLoadingCard from '@features/dashboard/SelfLoadingCard';
import SettingsButton from '@features/dashboard/SettingsButton';
import SyncButton from '@features/dashboard/SyncButton';
import { greetingKey } from '@features/dashboard/greeting';
import { useGoalProfile } from '@shared/useGoalProfile';
import strings from './DashboardScreen.i18n';
import { TOP_FADE_HEIGHT } from '@core/constants';
import ScreenHeader from '@shared/ScreenHeader';
import { useHomeCards } from '@features/dashboard/useHomeCards';
import type { HomeCardKey } from '@core/utils/homeCards';
import { ActivityTile, CaffeineTile, SaunaTile, StressTile, TodayTile, TrainingTile, WaterTile } from '@features/dashboard/CompactCards';
import WaterCard from '@features/dashboard/WaterCard';
import { useWater } from '@features/dashboard/useWater';
import StressCard from '@features/dashboard/StressCard';
import StressWeekSheet from '@features/dashboard/StressWeekSheet';
import { useHasTrainingPlan } from '@features/dashboard/useHasTrainingPlan';
import { useStress } from '@features/dashboard/useStress';
import SaunaCard from '@features/dashboard/SaunaCard';
import SaunaSheet from '@features/dashboard/SaunaSheet';
import { useSauna } from '@features/dashboard/useSauna';
import ActivityCard from '@features/dashboard/ActivityCard';
import ActivitySheet from '@features/dashboard/ActivitySheet';
import TrainingCard from '@features/dashboard/TrainingCard';
import CardSetupNote from '@features/dashboard/CardSetupNote';
import CaffeineCard from '@features/dashboard/CaffeineCard';
import CaffeineSheet from '@features/dashboard/CaffeineSheet';
import { useCaffeine } from '@features/dashboard/useCaffeine';
import SmartTargetNote, { hasSmartTargetNote } from '@features/dashboard/SmartTargetNote';
import { SuctionPiece } from '@features/dashboard/ChameleonLick';
import { useSmartTracker } from '@features/dashboard/useSmartTracker';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import TopFade from '@shared/TopFade';

/**
 * The home screen: a greeting, then the cards the user keeps on Start, in their order
 * (#257): the goal phase with the weight, today's meals and what has been eaten,
 * and the optional water, sauna, stress, caffeine, activity, training, steps, sleep, heart, contacts, sunscreen, alcohol and smoking cards. Pulling down reloads everything.
 * @param props - Screen props from the navigator
 * @returns Rendered dashboard screen
 */
const DashboardScreen = ({ navigation }: RootScreenProps<'Dashboard'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const [refreshing, setRefreshing] = useState(false);

    const dashboard = useGoalProfile();
    const { reload: reloadProfile } = dashboard;

    // A new day loads everything below afresh, since the loads depend on it.
    const today = useToday();
    const todayNutrition = useTodayNutrition(today);
    const { reload: reloadToday } = todayNutrition;
    // What Start counts as eaten: the ticked meals, or the whole plan when the
    // user ticks only at the end of the week (Settings → General, #245).
    const eaten = dashboard.countsPlanned ? todayNutrition.planned : todayNutrition.consumed;

    const { activity } = dashboard;
    const [activityOpen, setActivityOpen] = useState(false);
    const { rows, passive, rowsBelow, isShown, isPassive, isTileRow, reload: reloadHomeCards } = useHomeCards(today);
    const sauna = useSauna(today, isPassive('sauna'));
    const { reload: reloadSauna } = sauna;
    const [saunaOpen, setSaunaOpen] = useState(false);
    // Without its card there is no telling why the water goal is higher, so it counts only with it.
    const saunaGlasses = isShown('sauna') ? sauna.extraGlasses : 0;
    const water = useWater(today, activity?.hours.stressful, saunaGlasses);
    const { reload: reloadWater } = water;
    const stress = useStress(today, toWeekStartDay(dashboard.profile?.settings.weekStartDay));
    const { reload: reloadStress } = stress;
    const stressToday = stress.levels[today] ?? null;
    const [stressWeekOpen, setStressWeekOpen] = useState(false);
    const caffeine = useCaffeine();
    const { reload: reloadCaffeine } = caffeine;
    const [caffeineOpen, setCaffeineOpen] = useState(false);
    const tracker = useSmartTracker(today, reloadProfile);
    const { reload: reloadTracker } = tracker;

    useLoadWhenShown(
        useCallback(() => {
            void reloadProfile();
            void reloadToday();
            void reloadWater();
            void reloadSauna();
            void reloadStress();
            void reloadCaffeine();
            void reloadHomeCards();
            void reloadTracker();
        }, [reloadProfile, reloadToday, reloadWater, reloadSauna, reloadStress, reloadCaffeine, reloadHomeCards, reloadTracker]),
    );

    const handleRefresh = async (): Promise<void> => {
        setRefreshing(true);
        await Promise.all([reloadProfile(), reloadToday(), reloadWater(), reloadSauna(), reloadStress(), reloadCaffeine(), reloadHomeCards(), reloadTracker()]);
        setRefreshing(false);
    };

    // The training card says whether today is trained; with a plan the activity card is for what was done on top (#500).
    const trainingProps = { today, activity, onLogged: () => { void reloadProfile(); } };
    const onlyExtras = useHasTrainingPlan();

    const openCardSettings = (card: HomeCardKey): void => navigation.navigate('Settings', { page: 'home', card });

    // What the cards need that load the rest themselves.
    const ownProps = (card: HomeCardKey) => ({ today, onOpenSettings: () => openCardSettings(card), onOpenTree: () => navigation.navigate('Tree'), onOpenPoints: () => navigation.navigate('Points') });

    // A card as a small tile (#331); null for one that has none.
    const renderTile = (card: HomeCardKey): ReactElement | null => {
        switch (card) {
            case 'today':
                return <TodayTile key={card} calories={eaten.calories} target={dashboard.targets.calories} onPress={() => navigation.navigate('Diet')} />;
            case 'water':
                return (
                    <WaterTile
                        key={card}
                        glasses={water.glasses}
                        goal={water.goal}
                        onAddGlass={water.addGlass}
                        onPress={() => openCardSettings(card)}
                    />
                );
            case 'sauna':
                return <SaunaTile key={card} sauna={sauna} onPress={() => setSaunaOpen(true)} />;
            case 'stress':
                return (
                    <StressTile
                        key={card}
                        level={stressToday}
                        onChange={level => stress.setLevel([today], level)}
                        onPress={() => setStressWeekOpen(true)}
                    />
                );
            case 'caffeine':
                return <CaffeineTile key={card} mgInBody={caffeine.mgInBody} bedtime={caffeine.bedtime} onPress={() => setCaffeineOpen(true)} />;
            case 'activity':
                return (
                    <ActivityTile
                        key={card}
                        activity={activity}
                        onPress={() => (activity ? setActivityOpen(true) : navigation.navigate('ProfileSetup'))}
                    />
                );
            case 'training':
                return <TrainingTile key={card} {...trainingProps} />;
            case 'phase':
                return null;
            default:
                return <SelfLoadingCard key={card} {...ownProps(card)} card={card} isTile />;
        }
    };

    // One card of Start, by its key, in the pieces the black hole swallows one by one (ChameleonLick).
    const renderCard = (card: HomeCardKey): ReactElement => {
        switch (card) {
            case 'phase':
                // The smart target's word belongs to the phase, so it sits right under it (#316).
                return (
                    <React.Fragment key={card}>
                        <SuctionPiece isLast>
                            <PhaseWeightCard
                                phase={dashboard.phase}
                                range={dashboard.range}
                                spans={dashboard.phaseSpans}
                                plannedPhases={dashboard.plannedPhases}
                                onPhaseChange={phase => { void dashboard.setPhase(phase).then(reloadTracker); }}
                                caloriesFor={dashboard.caloriesFor}
                                onStartDateChange={dashboard.setPhaseStart}
                                onEndDateChange={end => { void dashboard.setPhaseEnd(end).then(reloadTracker); }}
                                phaseGoal={dashboard.phaseGoal}
                                goalBasis={dashboard.goalBasis}
                                onPhaseGoalChange={(goal, end) => { void dashboard.setPhaseGoal(goal, end).then(reloadTracker); }}
                                onPlannedPhasesChange={dashboard.setPlannedPhases}
                                initialWeight={dashboard.weight ?? 0}
                                planLine={dashboard.planLine}
                                refeed={dashboard.refeed}
                            />
                        </SuctionPiece>
                        {hasSmartTargetNote(tracker.suggestion, tracker.unseenChange) ? (
                            <SuctionPiece>
                                <SmartTargetNote
                                    suggestion={tracker.suggestion}
                                    unseenChange={tracker.unseenChange}
                                    onAccept={() => { void tracker.accept(); }}
                                    onDismiss={() => { void tracker.dismiss(); }}
                                    onSeen={() => { void tracker.markSeen(); }}
                                />
                            </SuctionPiece>
                        ) : null}
                    </React.Fragment>
                );
            case 'today':
                return (
                    <SuctionPiece key={card}>
                        <TodayCard
                            nextMeal={todayNutrition.nextMeal}
                            consumed={eaten}
                            countsPlanned={dashboard.countsPlanned}
                            targets={dashboard.targets}
                            calorieTolerance={dashboard.calorieTolerance}
                            onOpenPlanner={() => navigation.navigate('Diet')}
                            hasPlan={todayNutrition.entries.length > 0}
                            isLoading={todayNutrition.isLoading}
                            onToggleMeal={entryId => { void todayNutrition.toggleEntry(entryId); }}
                        />
                    </SuctionPiece>
                );
            case 'water':
                return (
                    <SuctionPiece key={card}>
                        <WaterCard
                            glasses={water.glasses}
                            goal={water.goal}
                            activityExtra={water.activityExtra}
                            saunaExtra={saunaGlasses}
                            onAddGlass={water.addGlass}
                            onRemoveGlass={water.removeGlass}
                            run={water.run}
                            onFillUp={water.fillUp}
                            onEmpty={water.empty}
                            onChangeGoal={() => openCardSettings(card)}
                        />
                    </SuctionPiece>
                );
            case 'sauna':
                return <SuctionPiece key={card}><SaunaCard sauna={sauna} onOpenSettings={() => openCardSettings(card)} /></SuctionPiece>;
            case 'stress':
                return (
                    <SuctionPiece key={card}>
                        <StressCard
                            level={stressToday}
                            onChange={level => stress.setLevel([today], level)}
                            onOpenWeek={() => setStressWeekOpen(true)}
                        />
                    </SuctionPiece>
                );
            case 'caffeine':
                return (
                    <SuctionPiece key={card}>
                        <CaffeineCard
                            mgInBody={caffeine.mgInBody}
                            rising={caffeine.rising}
                            bedtime={caffeine.bedtime}
                            intakes={caffeine.intakes}
                            now={caffeine.now}
                            settings={caffeine.settings}
                            onAdd={() => setCaffeineOpen(true)}
                            onOpenSettings={() => openCardSettings(card)}
                        />
                    </SuctionPiece>
                );
            case 'training':
                return <SuctionPiece key={card}><TrainingCard {...trainingProps} /></SuctionPiece>;
            case 'activity':
                return (
                    <SuctionPiece key={card}>
                        <ActivityCard
                            activity={activity}
                            target={dashboard.targets.calories}
                            onlyExtras={onlyExtras}
                            onOpenAll={() => setActivityOpen(true)}
                            onOpenProfile={() => navigation.navigate('ProfileSetup')}
                        />
                    </SuctionPiece>
                );
            default:
                return <SuctionPiece key={card}><SelfLoadingCard {...ownProps(card)} card={card} /></SuctionPiece>;
        }
    };

    const renderRows = (shownRows: readonly HomeCardKey[][]): ReactElement[][] => shownRows.map((row, index) => (
        isTileRow(row)
            ? [(
                <SuctionPiece key={row.join('-')} style={isTileRow(shownRows[index - 1]) ? styles.tilesBelow : null}>
                    <View style={styles.tiles}>{row.flatMap(card => renderTile(card) ?? [])}</View>
                </SuctionPiece>
            )]
            : row.map(renderCard)
    ));

    return (
        <SafeAreaView testID="screen-dashboard" edges={TAB_SCREEN_EDGES} style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />

            <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primaryText} />}
            >
                <SuctionPiece>
                    <ScreenHeader
                        eyebrow={`${t(greetingKey(new Date().getHours()))},`}
                        title={dashboard.profile?.name || t('fallbackName')}
                    >
                        <SyncButton />
                        <SettingsButton onPress={() => navigation.navigate('Settings')} />
                    </ScreenHeader>
                </SuctionPiece>

                <CardSetupNote onOpen={() => navigation.navigate('CardSetup')} />

                {renderRows(rows)}
                {passive.length > 0 ? (
                    <SuctionPiece>
                        <PassiveCard
                            cards={passive}
                            today={today}
                            water={water}
                            sauna={sauna}
                            stressLevel={stress.levels[today]}
                            onOpenStress={() => setStressWeekOpen(true)}
                            onAdjust={() => navigation.navigate('Settings', { page: 'home' })}
                        />
                    </SuctionPiece>
                ) : null}
                {renderRows(rowsBelow)}
            </ScrollView>

            <StressWeekSheet
                visible={stressWeekOpen}
                weeks={stress.weeks}
                today={today}
                levels={stress.levels}
                isActive={!isPassive('stress')}
                onChange={stress.setLevel}
                onClose={() => setStressWeekOpen(false)}
            />
            <SaunaSheet
                visible={saunaOpen}
                sauna={sauna}
                onOpenSettings={() => { setSaunaOpen(false); openCardSettings('sauna'); }}
                onClose={() => setSaunaOpen(false)}
            />
            <ActivitySheet
                visible={activityOpen}
                activity={activity}
                target={dashboard.targets.calories}
                onlyExtras={onlyExtras}
                onOpenProfile={() => { setActivityOpen(false); navigation.navigate('ProfileSetup'); }}
                onClose={() => setActivityOpen(false)}
            />
            <CaffeineSheet
                visible={caffeineOpen}
                intakes={caffeine.intakes}
                onAdd={caffeine.add}
                onRemove={caffeine.remove}
                onClose={() => setCaffeineOpen(false)}
            />

            {/* Content scrolled up fades out under the status bar; drawn by the screen, so it moves with a swipe. */}
            <TopFade />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    // Starts the screen below the fade under the status bar (TopFade).
    container: {
        flex: 1,
        paddingTop: TOP_FADE_HEIGHT,
        backgroundColor: colors.background,
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 20 + ASSISTANT_ROOM,
        gap: SECTION_GAP,
    },
    // Small tiles, two side by side.
    tiles: {
        flexDirection: 'row',
        gap: LIST_ITEM_GAP,
    },
    tilesBelow: {
        marginTop: LIST_ITEM_GAP - SECTION_GAP,
    },
});

export default DashboardScreen;
