/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import i18n from '@i18n/i18n';
import { WATER_GLASS_ML } from '@core/constants';
import { formatLitres } from '@core/utils/water';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import Button from '@shared/Button';
import HapticTap, { withTapFeedback } from '@shared/HapticTap';
import IconButton from '@shared/IconButton';
import { MinusIcon, PlusIcon } from '@shared/icons';
import CheckCircle from '@shared/CheckCircle';
import type { Assumption } from '@features/dashboard/useAssumption';
import WaterDrop from '@features/dashboard/WaterDrop';
import type { WaterRun } from '@features/dashboard/useWater';
import strings from './WaterCard.i18n';

/** Props of {@link WaterCard}. */
export interface WaterCardProps {
    /** For the passive card (#565): how much to drink today, ticked off by itself, without the drop and the buttons (#527). */
    assumption?: Assumption;
    /** The glasses drunk today. */
    glasses: number;
    /** While the card fills up or empties: where to and how long, so the water moves there in one go. */
    run?: WaterRun | null;
    /** The daily goal in glasses. */
    goal: number;
    /** How many glasses of it are for the day's activity (#421). */
    activityExtra?: number;
    /** How many are for the day's sauna (#433). */
    saunaExtra?: number;
    onAddGlass: () => void;
    onRemoveGlass: () => void;
    /** Drinks everything up to the goal: a long press on the drop or the button. */
    onFillUp: () => void;
    /** Takes every glass back: a long press on the minus. */
    onEmpty: () => void;
    /** Opens the settings where the goal is set. */
    onChangeGoal: () => void;
}

const DROP_WIDTH = 100;

/**
 * Start's optional water card (#257): a drop that fills with each glass, the litres drunk against
 * the goal, and buttons for one glass more or back. Tapping the drop drinks a glass too, and
 * holding it or the button fills up to the goal (#368); holding the minus empties it (#386).
 * As a passive card it says how much to drink today, with a tick to take away when it was not drunk (#527, #565).
 * @param props - Component props, see {@link WaterCardProps}
 * @returns The card
 */
const WaterCard = ({
    assumption, glasses, run = null, goal, activityExtra = 0, saunaExtra = 0, onAddGlass, onRemoveGlass, onFillUp, onEmpty, onChangeGoal,
}: WaterCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const reached = glasses >= goal;
    const litres = (count: number): string => formatLitres(count, i18n.language);
    // What raised today's goal, counted or not.
    const extras = (
        <>
            {activityExtra > 0 ? <Text style={styles.note} testID="water-activity">{t('activity', { litres: litres(activityExtra) })}</Text> : null}
            {saunaExtra > 0 ? <Text style={styles.note} testID="water-sauna">{t('sauna', { litres: litres(saunaExtra) })}</Text> : null}
        </>
    );

    if (assumption) {
        return (
            <View testID="water-card">
                <SectionHeader title={t('title')} actionLabel={t('changeGoal')} onAction={onChangeGoal} actionTestID="water-change-goal" />
                <Card style={styles.card}>
                    <View style={[styles.side, styles.figures]}>
                        <Text style={styles.litres} testID="water-litres">{t('litres', { litres: litres(goal) })}</Text>
                        <Text style={styles.goal}>{t('toDrink')}</Text>
                        {extras}
                        <Text style={styles.note} testID="water-assumed">{t(assumption.holds ? 'common:byItself' : 'common:notToday')}</Text>
                    </View>
                    <CheckCircle checked={assumption.holds} onToggle={assumption.toggle} label={t('drunk')} isAssumed quiet testID="water-tick" />
                </Card>
            </View>
        );
    }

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
                        {extras}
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
    buttons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
});

export default WaterCard;
