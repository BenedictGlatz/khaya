/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { ASSISTANT_ROOM } from '@features/assistant/assistantRoom';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { loadHomeCards, saveCardSetupSeen, saveHomeCards } from '@core/storage';
import { DEFAULT_HOME_CARDS, TRACKING_CHOICE_CARDS, homeCardGroup, homeCardSize, withHomeCardGroup, withHomeCardSize } from '@core/utils/homeCards';
import type { HomeCardKey, HomeCardSize, HomeCards, TrackingGroup } from '@core/utils/homeCards';
import CardSizeSwitch from '@features/settings/CardSizeSwitch';
import sizeStrings from '@features/settings/CardSizeSwitch/CardSizeSwitch.i18n';
import cardStrings from '@features/settings/HomeCardsSettings/HomeCardsSettings.i18n';
import SunscreenCardSettings from '@features/settings/SunscreenCardSettings';
import { useTranslations } from '@i18n/useTranslations';
import { TAB_SCREEN_EDGES } from '@navigation/tabScreenEdges';
import type { RootScreenProps } from '@navigation/types';
import BedtimeField from '@shared/BedtimeField';
import BottomBarSpace from '@shared/BottomBarSpace';
import Button from '@shared/Button';
import Card from '@shared/Card';
import ScreenHeader from '@shared/ScreenHeader';
import SectionHeader from '@shared/SectionHeader';
import SegmentedControl from '@shared/SegmentedControl';
import TopFade from '@shared/TopFade';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { PAGE_PADDING, SECTION_GAP } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import strings from './CardSetupScreen.i18n';

/**
 * Asks for the bedtime and which cards Start shows, how big, and active or passive (#566): after the first profile, and once for whoever
 * had one before. Nothing is needed; every choice saves itself and can be changed later in the settings.
 * @param props - Screen props from the navigator
 * @returns The page
 */
const CardSetupScreen = ({ navigation, route }: RootScreenProps<'CardSetup'>): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: tCard } = useTranslations(cardStrings);
    const { t: tSize } = useTranslations(sizeStrings);
    const [cards, setCards] = useState<HomeCards>(DEFAULT_HOME_CARDS);
    const isFirstSetup = route.params?.isFirstSetup === true;

    useEffect(() => {
        let active = true;
        // Whoever sees this page was asked, however they leave it.
        void saveCardSetupSeen();
        void loadHomeCards().then(stored => {
            if (active) setCards(stored);
        });
        return () => { active = false; };
    }, []);
    const change = (changed: HomeCards): void => {
        setCards(changed);
        void saveHomeCards(changed);
    };
    const finish = (): void => {
        if (isFirstSetup) navigation.replace('Tabs', { screen: 'Dashboard' });
        else navigation.goBack();
    };

    const renderCard = (card: HomeCardKey, index: number): ReactElement => {
        const group = homeCardGroup(cards, card);
        const size = homeCardSize(cards, card);
        // As in the settings: only a passive card can be off (#565).
        const sizes: HomeCardSize[] = group === 'active' ? ['compact', 'full'] : ['off', 'compact', 'full'];
        return (
            <View key={card} style={[styles.card, index > 0 ? styles.divided : null]} testID={`setup-${card}`}>
                <View style={styles.row}>
                    <View style={styles.texts}>
                        <Text style={styles.name}>{tCard(card)}</Text>
                        <Text style={styles.hint}>{tCard(`${card}Hint`)}</Text>
                    </View>
                    <View>
                        <CardSizeSwitch name={tCard(card)} card={card} sizes={sizes} selected={size} onSelect={next => change(withHomeCardSize(cards, card, next))} />
                        <Text style={styles.size} testID={`setup-${card}-size`}>{tSize(size)}</Text>
                    </View>
                </View>
                {/* A card with nothing to tick off has no such choice. */}
                {TRACKING_CHOICE_CARDS.includes(card) && group !== 'main' ? (
                    <View style={styles.choice}>
                        {/* Only what is on has the accent, so a glance tells which cards were chosen. */}
                        <SegmentedControl<TrackingGroup>
                            options={[
                                { value: 'passive', label: t('passiveTitle'), testID: `setup-${card}-passive` },
                                { value: 'active', label: t('activeTitle'), testID: `setup-${card}-active` },
                            ]}
                            selected={group}
                            onSelect={next => change(withHomeCardGroup(cards, card, next))}
                            tone={size === 'off' ? 'quiet' : 'accent'}
                            stretch
                        />
                    </View>
                ) : null}
                {card === 'sunscreen' && size !== 'off' ? <View style={styles.choice}><SunscreenCardSettings /></View> : null}
            </View>
        );
    };

    return (
        <SafeAreaView edges={isFirstSetup ? undefined : TAB_SCREEN_EDGES} testID="screen-card-setup" style={styles.container}>
            <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <ScreenHeader title={t('title')} subtitle={t('subtitle')} />
                <View style={styles.section}>
                    <SectionHeader title={t('sleep')} />
                    <Card><BedtimeField /></Card>
                </View>
                <View style={styles.section}>
                    <SectionHeader title={t('cards')} />
                    <View style={styles.meaning}>
                        <Text style={styles.hint}><Text style={styles.word}>{t('activeTitle')}: </Text>{t('activeHint')}</Text>
                        <Text style={styles.hint}><Text style={styles.word}>{t('passiveTitle')}: </Text>{t('passiveHint')}</Text>
                    </View>
                    <Card>{DEFAULT_HOME_CARDS.hidden.map(renderCard)}</Card>
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <Button title={t('done')} onPress={finish} testID="card-setup-done" />
            </View>
            {isFirstSetup ? null : <BottomBarSpace fade={false} />}
            <TopFade />
        </SafeAreaView>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: TOP_FADE_HEIGHT,
        backgroundColor: colors.background,
    },
    scroll: {
        flex: 1,
    },
    content: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 16,
        paddingBottom: 24 + ASSISTANT_ROOM,
        gap: SECTION_GAP,
    },
    section: {
        width: '100%',
    },
    meaning: {
        gap: 2,
        marginTop: -6,
        marginBottom: 12,
    },
    word: {
        color: colors.text,
    },
    card: {
        paddingVertical: 14,
    },
    divided: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
    },
    row: {
        flexDirection: 'row',
        gap: 12,
    },
    texts: {
        flex: 1,
    },
    size: {
        ...TEXT.label,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: 3,
    },
    name: {
        ...TEXT.listItem,
        color: colors.text,
    },
    hint: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    choice: {
        marginTop: 10,
    },
    footer: {
        paddingHorizontal: PAGE_PADDING,
        paddingTop: 8,
        paddingBottom: 12,
    },
});

export default CardSetupScreen;
