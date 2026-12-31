/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { AccessibilityActionEvent } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { DRAG_LONG_PRESS_MS } from '@core/constants';
import { loadHomeCards, saveHomeCards } from '@core/storage';
import { COMPACTABLE_HOME_CARDS, DEFAULT_HOME_CARDS } from '@core/utils/homeCards';
import type { HomeCardKey, HomeCards } from '@core/utils/homeCards';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import SegmentedControl from '@shared/SegmentedControl';
import { GripIcon } from '@shared/icons';
import { useDragReorder } from '@shared/useDragReorder';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import WaterCardSettings from '@features/settings/WaterCardSettings';
import SaunaCardSettings from '@features/settings/SaunaCardSettings';
import CaffeineCardSettings from '@features/settings/CaffeineCardSettings';
import StepsCardSettings from '@features/settings/StepsCardSettings';
import strings from './HomeCardsSettings.i18n';
import SettingHint from '@shared/SettingHint';
import StudyNote from '@shared/StudyNote';

const GRIP_SIZE = 20;

// The new order after moving one card from a place to another.
const moved = (order: HomeCardKey[], fromIndex: number, toIndex: number): HomeCardKey[] => {
    const next = [...order];
    const [card] = next.splice(fromIndex, 1);
    if (card !== undefined) next.splice(toIndex, 0, card);
    return next;
};

/**
 * Settings → Start page (#257): every card Start can show, with a switch each,
 * in Start's order, and whether it is a full card or a small tile (#331). Holding a card picks it up to drag it to another place; the water, sauna,
 * caffeine and steps cards also have settings of their own. All are kept with the settings, so the web app syncs them.
 * @returns The section
 */
const HomeCardsSettings = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);
    const [cards, setCards] = useState<HomeCards>(DEFAULT_HOME_CARDS);

    useEffect(() => {
        let active = true;
        void loadHomeCards().then(storedCards => {
            if (active) setCards(storedCards);
        });
        return () => { active = false; };
    }, []);

    const change = (next: HomeCards): void => {
        setCards(next);
        void saveHomeCards(next);
    };
    const moveCard = (fromIndex: number, toIndex: number): void => {
        if (toIndex < 0 || toIndex >= cards.order.length) return;
        change({ ...cards, order: moved(cards.order, fromIndex, toIndex) });
    };
    const setShown = (card: HomeCardKey, shown: boolean): void => {
        const hidden = shown ? cards.hidden.filter(key => key !== card) : [...cards.hidden, card];
        change({ ...cards, hidden });
    };
    const setCompact = (card: HomeCardKey, isCompact: boolean): void => {
        const others = (cards.compact ?? []).filter(key => key !== card);
        change({ ...cards, compact: isCompact ? [...others, card] : others });
    };
    const drag = useDragReorder(cards.order.length, moveCard);

    return (
        <View style={settingsPageStyles.section}>
            <SectionHeader title={t('title')}>
                <SettingHint style={styles.dragHint}>{t('dragHint')}</SettingHint>
            </SectionHeader>
            <Card style={settingsPageStyles.rowsCard}>
                <View {...drag.panHandlers}>
                    {cards.order.map((card, index) => {
                        const shown = !cards.hidden.includes(card);
                        const pickedUp = drag.draggedIndex === index;
                        const onAccessibilityAction = (event: AccessibilityActionEvent): void => {
                            moveCard(index, event.nativeEvent.actionName === 'moveUp' ? index - 1 : index + 1);
                        };
                        return (
                            <Animated.View
                                key={card}
                                onLayout={drag.rowLayout(index)}
                                style={[
                                    styles.row,
                                    index > 0 ? shared.cardRowDivider : null,
                                    drag.rowMotion(index),
                                    pickedUp ? styles.pickedUp : null,
                                ]}
                                testID={`home-card-row-${card}`}
                            >
                                <Pressable
                                    style={styles.handle}
                                    onLongPress={() => drag.start(index)}
                                    onPressIn={drag.pressIn}
                                    onPressOut={drag.release}
                                    delayLongPress={DRAG_LONG_PRESS_MS}
                                    accessibilityLabel={t(card)}
                                    accessibilityActions={[{ name: 'moveUp', label: t('moveUp') }, { name: 'moveDown', label: t('moveDown') }]}
                                    onAccessibilityAction={onAccessibilityAction}
                                >
                                    <GripIcon color={colors.textMuted} size={GRIP_SIZE} />
                                    <View style={shared.cardRowText}>
                                        <Text selectable={false} style={shared.cardRowTitle}>{t(card)}</Text>
                                        <SettingHint selectable={false} style={shared.cardRowHint}>{t(`${card}Hint`)}</SettingHint>
                                    </View>
                                </Pressable>
                                <Switch
                                    value={shown}
                                    onValueChange={value => setShown(card, value)}
                                    trackColor={{ false: colors.switchTrack, true: colors.primary }}
                                    thumbColor={colors.switchThumb}
                                    {...{ activeThumbColor: colors.switchThumb }}
                                    accessibilityLabel={t(card)}
                                    testID={`home-card-${card}`}
                                />
                                {shown && COMPACTABLE_HOME_CARDS.includes(card) ? (
                                    <View style={styles.size}>
                                        <SegmentedControl
                                            options={[
                                                { value: 'full', label: t('full'), testID: `home-card-full-${card}` },
                                                { value: 'compact', label: t('compact'), testID: `home-card-compact-${card}` },
                                            ]}
                                            selected={cards.compact?.includes(card) ? 'compact' : 'full'}
                                            onSelect={size => setCompact(card, size === 'compact')}
                                            tone="quiet"
                                        />
                                    </View>
                                ) : null}
                                {card === 'water' && shown ? <WaterCardSettings /> : null}
                                {card === 'sauna' && shown ? <SaunaCardSettings /> : null}
                                {card === 'caffeine' && shown ? <CaffeineCardSettings /> : null}
                                {card === 'steps' && shown ? <StepsCardSettings /> : null}
                            </Animated.View>
                        );
                    })}
                </View>
            </Card>
            <SettingHint style={styles.footnote}>{t('footnote')}</SettingHint>
            <StudyNote topic="withoutCard" style={styles.withoutCard} />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    dragHint: {
        ...TEXT.label,
        marginLeft: 'auto',
        color: colors.textSecondary,
    },
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        paddingVertical: 14,
        gap: 12,
        backgroundColor: colors.surface,
    },
    pickedUp: {
        borderRadius: 16,
        borderWidth: 2,
        borderColor: colors.primary,
    },
    handle: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    // In line with the row's texts, past the grip.
    size: {
        width: '100%',
        paddingLeft: GRIP_SIZE + 12,
    },
    footnote: {
        ...TEXT.label,
        color: colors.textMuted,
        marginTop: 10,
        paddingHorizontal: 4,
    },
    withoutCard: {
        marginTop: 16,
        marginHorizontal: 4,
    },
});

export default HomeCardsSettings;
