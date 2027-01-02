/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { NAV_BAR_SIDE_GAP } from '@theme/surfaces';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { loadHomeCards, saveHomeCards } from '@core/storage';
import { DEFAULT_HOME_CARDS, TRACKING_CHOICE_CARDS, homeCardGroup, movedInGroup, movedOnStart, withHomeCardGroup, withHomeCardSize } from '@core/utils/homeCards';
import type { HomeCardGroup as Group, HomeCardKey, HomeCards, TrackingGroup } from '@core/utils/homeCards';
import CardDropZone from '@features/settings/CardDropZone';
import type { DropArea } from '@features/settings/CardDropZone';
import HomeCardGroup from '@features/settings/HomeCardGroup';
import type { CardDrag } from '@features/settings/HomeCardGroup';
import HomeCardSheet from '@features/settings/HomeCardSheet';
import { settingsPageStyles } from '@features/settings/settingsStyles';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';
import { CheckIcon } from '@shared/icons';
import strings from './HomeCardsSettings.i18n';

// How long it says that a card changed its group.
const MESSAGE_MS = 2500;
// A finger just beside the area still counts as over it.
const DROP_MARGIN = 14;

/** Props of {@link HomeCardsSettings}. */
export interface HomeCardsSettingsProps {
    /** The card whose own settings are open at first, when Start's card led here. */
    openCard?: HomeCardKey;
    /** Hands over what lies still above the scrolled page: the drop area and the word on what changed. */
    onOverlay: (overlay: ReactNode) => void;
}

const otherGroup = (group: Group): TrackingGroup => (group === 'active' ? 'passive' : 'active');

/**
 * Settings → Start page (#257, #565): every card Start can show, in its groups and in their order: the main ones, those the user fills in and those that go by
 * themselves, with the size of each (#331). Holding a card picks it up to sort it or to drop it at the area of the other
 * group; a tap on its name opens its own settings. All are kept with the settings, so the web app syncs them.
 * @param props - Component props, see {@link HomeCardsSettingsProps}
 * @returns The section
 */
const HomeCardsSettings = ({ openCard, onOverlay }: HomeCardsSettingsProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const [cards, setCards] = useState<HomeCards>(DEFAULT_HOME_CARDS);
    const [isLoaded, setIsLoaded] = useState(false);
    // The card stays set while its sheet slides out.
    const [sheet, setSheet] = useState<{ card: HomeCardKey; isOpen: boolean }>({ card: openCard ?? 'water', isOpen: openCard !== undefined });
    const [held, setHeld] = useState<HomeCardKey | null>(null);
    const [isOver, setIsOver] = useState(false);
    const [switched, setSwitched] = useState<{ card: HomeCardKey; group: TrackingGroup } | null>(null);
    const dropArea = useRef<DropArea | null>(null);

    useEffect(() => {
        let active = true;
        void loadHomeCards().then(storedCards => {
            if (!active) return;
            setCards(storedCards);
            setIsLoaded(true);
        });
        return () => { active = false; };
    }, []);

    const change = (next: HomeCards): void => {
        setCards(next);
        void saveHomeCards(next);
    };
    const switchGroup = (card: HomeCardKey): void => {
        const group = otherGroup(homeCardGroup(cards, card));
        change(withHomeCardGroup(cards, card, group));
        setSwitched({ card, group });
    };

    // Only a card with a choice has an area to be dropped at.
    const dropGroup = held && TRACKING_CHOICE_CARDS.includes(held) ? otherGroup(homeCardGroup(cards, held)) : null;
    const isOverArea = (card: HomeCardKey, fingerY: number): boolean => {
        const area = dropArea.current;
        if (!area || !TRACKING_CHOICE_CARDS.includes(card)) return false;
        return homeCardGroup(cards, card) === 'passive' ? fingerY <= area.bottom + DROP_MARGIN : fingerY >= area.top - DROP_MARGIN;
    };
    // The two lists each report their own card; the one without a held card must not end the other's hold.
    const holdIn = useCallback((card: HomeCardKey | null): void => {
        dropArea.current = null;
        setIsOver(false);
        setHeld(card);
    }, []);
    const drag: CardDrag = {
        onHold: holdIn,
        onFinger: (card, fingerY) => setIsOver(isOverArea(card, fingerY)),
        onDrop: (card, fingerY) => {
            if (!isOverArea(card, fingerY)) return false;
            switchGroup(card);
            return true;
        },
    };

    useEffect(() => {
        if (!switched) return undefined;
        const timer = setTimeout(() => setSwitched(null), MESSAGE_MS);
        return () => clearTimeout(timer);
    }, [switched]);

    const message = switched ? t(switched.group === 'active' ? 'nowActive' : 'nowPassive', { card: t(switched.card) }) : null;
    useEffect(() => {
        const styles = createStyles(colors);
        onOverlay(
            <>
                {dropGroup ? <CardDropZone group={dropGroup} isOver={isOver} area={dropArea} /> : null}
                {message && !dropGroup ? (
                    <View style={styles.message} pointerEvents="none" accessibilityLiveRegion="polite" testID="home-card-switched">
                        <CheckIcon color={colors.primaryText} size={18} strokeWidth={3} />
                        <Text style={styles.messageText}>{message}</Text>
                    </View>
                ) : null}
            </>,
        );
    }, [dropGroup, isOver, message, colors, onOverlay]);
    useEffect(() => () => onOverlay(null), [onOverlay]);

    const styles = createStyles(colors);
    const group = (name: Group): ReactElement => (
        <HomeCardGroup
            group={name}
            cards={cards}
            onSize={(card, size) => change(withHomeCardSize(cards, card, size))}
            onMove={(card, place) => change(movedInGroup(cards, card, place))}
            onOpen={card => setSheet({ card, isOpen: true })}
            onSwitchGroup={switchGroup}
            drag={drag}
        />
    );

    return (
        <View style={settingsPageStyles.section}>
            {group('main')}
            {group('active')}
            {group('passive')}
            <SettingHint style={styles.footnote}>{t('footnote')}</SettingHint>
            <StudyNote topic="withoutCard" style={styles.withoutCard} />
            <HomeCardSheet
                visible={sheet.isOpen && isLoaded}
                card={sheet.card}
                cards={cards}
                onSwitchGroup={() => switchGroup(sheet.card)}
                onMove={step => change(movedOnStart(cards, sheet.card, step))}
                onClose={() => setSheet({ ...sheet, isOpen: false })}
            />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    footnote: {
        ...TEXT.label,
        color: colors.textMuted,
        paddingHorizontal: 4,
    },
    withoutCard: {
        marginTop: 16,
        marginHorizontal: 4,
    },
    message: {
        position: 'absolute',
        bottom: 12,
        alignSelf: 'center',
        marginHorizontal: NAV_BAR_SIDE_GAP,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: 24,
        backgroundColor: colors.surfaceLight,
        borderWidth: 1,
        borderColor: colors.edge,
    },
    messageText: {
        ...TEXT.link,
        color: colors.text,
    },
});

export default HomeCardsSettings;
