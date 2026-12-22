/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, SMALL_EDGE_WIDTH } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { SAUNA_EXTRA_GLASSES, WATER_GLASS_ML } from '@core/constants';
import { formatLitres } from '@core/utils/water';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import Button from '@shared/Button';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import IconButton from '@shared/IconButton';
import { MinusIcon, PlusIcon } from '@shared/icons';
import WaterDrop from '@features/dashboard/WaterDrop';
import type { WaterRun } from '@features/dashboard/useWater';
import strings from './WaterCard.i18n';

/** Props of {@link WaterCard}. */
export interface WaterCardProps {
    /** The glasses drunk today. */
    glasses: number;
    /** While the card fills up or empties: where to and how long, so the water moves there in one go. */
    run?: WaterRun | null;
    /** The daily goal in glasses. */
    goal: number;
    /** How many glasses of it are for the day's activity (#421). */
    activityExtra?: number;
    onAddGlass: () => void;
    onRemoveGlass: () => void;
    /** Drinks everything up to the goal: a long press on the drop or the button. */
    onFillUp: () => void;
    /** Takes every glass back: a long press on the minus. */
    onEmpty: () => void;
    /** Whether today is a sauna day, or null when the card does not offer them. */
    saunaDay: boolean | null;
    onToggleSaunaDay: () => void;
    /** Opens the settings where the goal is set. */
    onChangeGoal: () => void;
}

const DROP_WIDTH = 100;

/**
 * Start's optional water card (#257): a drop that fills with each glass, the litres drunk against
 * the goal, and buttons for one glass more or back. Tapping the drop drinks a glass too, and
 * holding it or the button fills up to the goal (#368); holding the minus empties it (#386). A sauna day raises the goal.
 * @param props - Component props, see {@link WaterCardProps}
 * @returns The card
 */
const WaterCard = ({
    glasses, run = null, goal, activityExtra = 0, onAddGlass, onRemoveGlass, onFillUp, onEmpty, saunaDay, onToggleSaunaDay, onChangeGoal,
}: WaterCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const reached = glasses >= goal;
    const litres = (count: number): string => formatLitres(count, i18n.language);

    return (
        <View testID="water-card">
            <SectionHeader title={t('title')} actionLabel={t('changeGoal')} onAction={onChangeGoal} actionTestID="water-change-goal" />
            <Card style={styles.card}>
                <Pressable
                    onPress={withTapFeedback(onAddGlass)}
                    onLongPress={withTapFeedback(onFillUp)}
                    accessibilityRole="button"
                    accessibilityLabel={t('drink', { ml: WATER_GLASS_ML })}
                    accessibilityHint={t('fillUp')}
                    accessibilityActions={[{ name: 'activate' }, { name: 'longpress', label: t('fillUp') }]}
                    onAccessibilityAction={event => (event.nativeEvent.actionName === 'longpress' ? onFillUp() : onAddGlass())}
                    testID="water-drop"
                >
                    <WaterDrop
                        fill={glasses / goal}
                        run={run === null ? null : { fill: run.target / goal, durationMs: run.durationMs }}
                        color={colors.primary}
                        background={colors.surface}
                        width={DROP_WIDTH}
                    />
                    <HapticTap />
                </Pressable>
                <View style={styles.side}>
                    <View style={styles.figures}>
                        <Text style={styles.litres} testID="water-litres">{t('litres', { litres: litres(glasses) })}</Text>
                        <Text style={styles.goal}>{t('ofGoal', { litres: litres(goal) })}</Text>
                        {activityExtra > 0 ? <Text style={styles.note} testID="water-activity">{t('activity', { litres: litres(activityExtra) })}</Text> : null}
                        <Text style={[styles.note, reached ? styles.noteReached : null]} testID="water-note">
                            {reached ? t('reached') : t('progress', { glasses, goal, ml: WATER_GLASS_ML })}
                        </Text>
                    </View>
                    <View style={styles.buttons}>
                        <IconButton
                            onPress={onRemoveGlass}
                            onLongPress={onEmpty}
                            accessibilityLabel={t('undo')}
                            accessibilityHint={t('empty')}
                            disabled={glasses === 0}
                            haptic
                            testID="water-remove"
                        >
                            <MinusIcon color={colors.textSecondary} size={20} />
                        </IconButton>
                        <Button
                            title={t('glass')}
                            onPress={onAddGlass}
                            onLongPress={onFillUp}
                            accessibilityHint={t('fillUp')}
                            compact
                            haptic
                            icon={<PlusIcon color={colors.onPrimary} size={20} />}
                            testID="water-add"
                        />
                    </View>
                    {saunaDay === null ? null : (
                        <Pressable
                            style={[styles.sauna, saunaDay ? styles.saunaOn : null]}
                            onPress={onToggleSaunaDay}
                            accessibilityRole="switch"
                            accessibilityState={{ checked: saunaDay }}
                            testID="water-sauna"
                        >
                            <Text style={[styles.saunaText, saunaDay ? styles.saunaTextOn : null]}>
                                {t('sauna', { litres: litres(SAUNA_EXTRA_GLASSES) })}
                            </Text>
                        </Pressable>
                    )}
                </View>
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 18,
        // Its buttons are held: text the iPhone selects under the finger would end the press.
        userSelect: 'none',
    },
    side: {
        flex: 1,
        gap: 10,
    },
    figures: {
        gap: 2,
    },
    litres: {
        ...TEXT.pageTitle,
        color: colors.text,
    },
    goal: {
        ...TEXT.link,
        color: colors.textSecondary,
    },
    note: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    noteReached: {
        color: colors.primaryText,
    },
    // A chip to switch on: outlined, and filled with the accent on a sauna day.
    sauna: {
        alignSelf: 'flex-start',
        minHeight: MIN_TOUCH_TARGET,
        justifyContent: 'center',
        paddingHorizontal: 16,
        borderRadius: MIN_TOUCH_TARGET / 2,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.line,
    },
    saunaOn: {
        borderColor: colors.primary,
        backgroundColor: colors.primary,
    },
    saunaText: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    saunaTextOn: {
        color: colors.onPrimary,
    },
    buttons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
});

export default WaterCard;
