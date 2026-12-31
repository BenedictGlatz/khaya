/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { AccessibilityActionEvent } from 'react-native';
import { DRAG_LONG_PRESS_MS } from '@core/constants';
import { ALWAYS_ACTIVE_HOME_CARDS, COMPACTABLE_HOME_CARDS, TRACKING_CHOICE_CARDS, homeCardGroup, homeCardSize } from '@core/utils/homeCards';
import type { HomeCardGroup as Group, HomeCardKey, HomeCardSize, HomeCards } from '@core/utils/homeCards';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import CardSizeSwitch from '@features/settings/CardSizeSwitch';
import sizeStrings from '@features/settings/CardSizeSwitch/CardSizeSwitch.i18n';
import cardStrings from '@features/settings/HomeCardsSettings/HomeCardsSettings.i18n';
import { useTranslations } from '@i18n/useTranslations';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import { GripIcon } from '@shared/icons';
import { useDragReorder } from '@shared/useDragReorder';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './HomeCardGroup.i18n';

const GRIP_SIZE = 20;

/** Follows a card held outside the list, to the area of the other group (#565). */
export interface CardDrag {
    /** The held card changed; null when it was let go. */
    onHold: (card: HomeCardKey | null) => void;
    onFinger: (card: HomeCardKey, fingerY: number) => void;
    /** Let go there: true when the card went to the other group. */
    onDrop: (card: HomeCardKey, fingerY: number) => boolean;
}

/** Props of {@link HomeCardGroup}. */
export interface HomeCardGroupProps {
    group: Group;
    cards: HomeCards;
    onSize: (card: HomeCardKey, size: HomeCardSize) => void;
    /** A card got another place among those of the group. */
    onMove: (card: HomeCardKey, place: number) => void;
    /** A tap on a card's name: its own settings. */
    onOpen: (card: HomeCardKey) => void;
    /** For a screen reader, which does not drag: puts a card into the other group. */
    onSwitchGroup: (card: HomeCardKey) => void;
    drag: CardDrag;
}

/**
 * One of the two groups of Start's cards in the settings (#565): the cards the user fills in, or those that go by themselves.
 * Each row says how big the card is. Holding a name picks the card up to sort it, a tap on it opens its settings.
 * @param props - Component props, see {@link HomeCardGroupProps}
 * @returns The group
 */
const HomeCardGroup = ({ group, cards, onSize, onMove, onOpen, onSwitchGroup, drag }: HomeCardGroupProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { t: tCard } = useTranslations(cardStrings);
    const { t: tSize } = useTranslations(sizeStrings);
    const members = cards.order.filter(card => homeCardGroup(cards, card) === group);

    const move = (from: number, to: number): void => {
        const card = members[from];
        if (card && to >= 0 && to < members.length) onMove(card, to);
    };
    const reorder = useDragReorder(members.length, move, {
        onFinger: (index, fingerY) => {
            const card = members[index];
            if (card) drag.onFinger(card, fingerY);
        },
        onDrop: (index, fingerY) => {
            const card = members[index];
            return card !== undefined && drag.onDrop(card, fingerY);
        },
    });
    const held = reorder.draggedIndex === null ? null : members[reorder.draggedIndex] ?? null;
    const { onHold } = drag;
    React.useEffect(() => onHold(held), [held, onHold]);

    // An active card is always on Start, so it cannot be switched off.
    const sizesOf = (card: HomeCardKey): HomeCardSize[] => [
        ...(group === 'passive' ? ['off' as const] : []),
        ...(COMPACTABLE_HOME_CARDS.includes(card) ? ['compact' as const] : []),
        'full',
    ];
    const statusOf = (card: HomeCardKey): string => {
        const size = tSize(homeCardSize(cards, card));
        return ALWAYS_ACTIVE_HOME_CARDS.includes(card) ? t('alwaysActive', { size }) : size;
    };

    return (
        <View style={settingsPageStyles.section} testID={`home-cards-${group}`}>
            <SectionHeader title={t(group)} />
            <Text style={styles.hint}>{t(`${group}Hint`)}</Text>
            <Card style={settingsPageStyles.rowsCard}>
                <View {...reorder.panHandlers}>
                    {members.map((card, index) => {
                        const canSwitch = TRACKING_CHOICE_CARDS.includes(card);
                        const onAccessibilityAction = ({ nativeEvent }: AccessibilityActionEvent): void => {
                            if (nativeEvent.actionName === 'switchGroup') onSwitchGroup(card);
                            else if (nativeEvent.actionName === 'activate') onOpen(card);
                            else move(index, nativeEvent.actionName === 'moveUp' ? index - 1 : index + 1);
                        };
                        return (
                            <Animated.View
                                key={card}
                                onLayout={reorder.rowLayout(index)}
                                style={[styles.row, index > 0 ? shared.cardRowDivider : null, reorder.rowMotion(index), held === card ? styles.held : null]}
                                testID={`home-card-row-${card}`}
                            >
                                <Pressable
                                    style={styles.handle}
                                    onPress={() => onOpen(card)}
                                    onLongPress={() => reorder.start(index)}
                                    onPressIn={reorder.pressIn}
                                    onPressOut={reorder.release}
                                    delayLongPress={DRAG_LONG_PRESS_MS}
                                    accessibilityRole="button"
                                    accessibilityLabel={`${tCard(card)}, ${statusOf(card)}`}
                                    accessibilityActions={[
                                        { name: 'activate' },
                                        { name: 'moveUp', label: t('moveUp') },
                                        { name: 'moveDown', label: t('moveDown') },
                                        ...(canSwitch ? [{ name: 'switchGroup', label: t(group === 'active' ? 'makePassive' : 'makeActive') }] : []),
                                    ]}
                                    onAccessibilityAction={onAccessibilityAction}
                                    testID={`home-card-open-${card}`}
                                >
                                    <GripIcon color={colors.textMuted} size={GRIP_SIZE} />
                                    <View style={shared.cardRowText}>
                                        <Text selectable={false} numberOfLines={1} style={[shared.cardRowTitle, homeCardSize(cards, card) === 'off' ? styles.off : null]}>{tCard(card)}</Text>
                                        <Text selectable={false} style={shared.cardRowHint}>{statusOf(card)}</Text>
                                    </View>
                                </Pressable>
                                <CardSizeSwitch
                                    name={tCard(card)}
                                    card={card}
                                    sizes={sizesOf(card)}
                                    selected={homeCardSize(cards, card)}
                                    onSelect={size => onSize(card, size)}
                                />
                            </Animated.View>
                        );
                    })}
                </View>
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    hint: {
        ...TEXT.secondary,
        color: colors.textSecondary,
        // Right under the heading, which keeps room for a card.
        marginTop: -8,
        marginBottom: 12,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        gap: 8,
        backgroundColor: colors.surface,
    },
    held: {
        borderRadius: 16,
        borderWidth: 2,
        borderColor: colors.primary,
        // The line between the rows sets these on its own.
        borderTopWidth: 2,
        borderTopColor: colors.primary,
    },
    handle: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    off: {
        color: colors.textMuted,
    },
});

export default HomeCardGroup;
