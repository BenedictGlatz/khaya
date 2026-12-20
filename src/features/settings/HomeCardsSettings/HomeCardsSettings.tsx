/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { AccessibilityActionEvent } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { DEFAULT_WATER_GOAL_GLASSES, DRAG_LONG_PRESS_MS, WATER_GOAL_LIMITS } from '@core/constants';
import { loadHomeCards, loadWaterGoal, saveHomeCards, saveWaterGoal } from '@core/storage';
import { DEFAULT_HOME_CARDS, clampWaterGoal } from '@core/utils/homeCards';
import type { HomeCardKey, HomeCards } from '@core/utils/homeCards';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import Stepper from '@shared/Stepper';
import { GripIcon } from '@shared/icons';
import { useDragReorder } from '@shared/useDragReorder';
import { createSettingsStyles, settingsPageStyles } from '@features/settings/settingsStyles';
import strings from './HomeCardsSettings.i18n';

const GRIP_SIZE = 20;

// The new order after moving one card from a place to another.
const moved = (order: HomeCardKey[], fromIndex: number, toIndex: number): HomeCardKey[] => {
    const next = [...order];
    const [card] = next.splice(fromIndex, 1);
    if (card !== undefined) next.splice(toIndex, 0, card);
    return next;
};

/**
 * Settings → Appearance → Cards on Start (#257): every card Start can show, with a switch each,
 * in Start's order. Holding a card picks it up to drag it to another place; the water card also
 * sets its daily goal. Both are kept with the settings, so the web app syncs them.
 * @returns The section
 */
const HomeCardsSettings = (): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const { t } = useTranslations(strings);
    const shared = createSettingsStyles(colors, isDarkMode);
    const styles = createStyles(colors);
    const [cards, setCards] = useState<HomeCards>(DEFAULT_HOME_CARDS);
    const [waterGoal, setWaterGoal] = useState(DEFAULT_WATER_GOAL_GLASSES);

    useEffect(() => {
        let active = true;
        void Promise.all([loadHomeCards(), loadWaterGoal()]).then(([storedCards, storedGoal]) => {
            if (!active) return;
            setCards(storedCards);
            setWaterGoal(storedGoal);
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
    const stepWaterGoal = (direction: 1 | -1): void => {
        const next = clampWaterGoal(waterGoal + direction);
        setWaterGoal(next);
        void saveWaterGoal(next);
    };

    const drag = useDragReorder(cards.order.length, moveCard);

    return (
        <View style={settingsPageStyles.section}>
            <SectionHeader title={t('title')}>
                <Text style={styles.dragHint}>{t('dragHint')}</Text>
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
                                        <Text selectable={false} style={shared.cardRowHint}>{t(`${card}Hint`)}</Text>
                                    </View>
                                </Pressable>
                                <Switch
                                    value={shown}
                                    onValueChange={value => setShown(card, value)}
                                    trackColor={{ false: colors.surfaceLight, true: colors.primary }}
                                    thumbColor={colors.text}
                                    {...{ activeThumbColor: colors.text }}
                                    accessibilityLabel={t(card)}
                                    testID={`home-card-${card}`}
                                />
                                {card === 'water' && shown ? (
                                    <View style={styles.goalRow}>
                                        <Text style={styles.goalLabel}>{t('dailyGoal')}</Text>
                                        <Stepper
                                            value={t('glasses', { count: waterGoal })}
                                            onDecrease={() => stepWaterGoal(-1)}
                                            onIncrease={() => stepWaterGoal(1)}
                                            decreaseLabel={t('fewerGlasses')}
                                            increaseLabel={t('moreGlasses')}
                                            canDecrease={waterGoal > WATER_GOAL_LIMITS.min}
                                            canIncrease={waterGoal < WATER_GOAL_LIMITS.max}
                                            testID="water-goal"
                                        />
                                    </View>
                                ) : null}
                            </Animated.View>
                        );
                    })}
                </View>
            </Card>
            <Text style={styles.footnote}>{t('footnote')}</Text>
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
    goalRow: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 32,
    },
    goalLabel: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    footnote: {
        ...TEXT.label,
        color: colors.textMuted,
        marginTop: 10,
        paddingHorizontal: 4,
    },
});

export default HomeCardsSettings;
