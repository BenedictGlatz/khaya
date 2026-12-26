/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { MIN_TOUCH_TARGET, PAGE_PADDING } from '@theme/surfaces';
import { useTranslations } from '@i18n/useTranslations';
import { WATER_GLASS_ML } from '@core/constants';
import type { TodaysActivity } from '@shared/useGoalProfile';
import trainingStrings from '@features/dashboard/TrainingCard/TrainingCard.i18n';
import { useTodaysTraining } from '@features/dashboard/useTodaysTraining';
import type { TodaysTrainingProps } from '@features/dashboard/useTodaysTraining';
import TrainingToday from '@features/dashboard/TrainingToday';
import activityStrings from '@features/dashboard/ActivityCard/ActivityCard.i18n';
import { formatSigned } from '@core/utils/signedNumber';
import type { StressLevel } from '@core/utils/stress';
import { formatLitres } from '@core/utils/water';
import BottomSheet from '@shared/BottomSheet';
import Card from '@shared/Card';
import CheckCircle from '@shared/CheckCircle';
import IconButton from '@shared/IconButton';
import SheetHeader from '@shared/SheetHeader';
import { ChevronRightIcon, PlayIcon, PlusIcon } from '@shared/icons';
import StressDots, { STRESS_DOTS_HEIGHT } from '@features/dashboard/StressDots';
import type { SaunaState } from '@features/dashboard/useSauna';
import scaleStrings from '@features/dashboard/StressScale/StressScale.i18n';
import { useMomentLabel } from '@features/dashboard/useMomentLabel';
import { useWeightHistory } from '@features/dashboard/WeightHistory/useWeightHistory';
import strings from './CompactCards.i18n';

const PLUS_SIZE = 20;
const ARROW_SIZE = 14;

// What every tile is made of: its name, one figure and a line under it.
interface TileProps {
    title: string;
    value?: string;
    /** In the place of the value, something to tap: a row {@link STRESS_DOTS_HEIGHT} high. */
    control?: ReactNode;
    note: string;
    /** The note in the accent, for a goal reached. */
    noteAccent?: boolean;
    /** Before the note, such as the trend's arrow. */
    noteIcon?: ReactNode;
    /** A button at the right edge. */
    action?: ReactNode;
    onPress: () => void;
    /** Holding the tile does something more, which the hint tells a screen reader. */
    onLongPress?: () => void;
    hint?: string;
    testID: string;
}

const Tile = ({ title, value, control, note, noteAccent = false, noteIcon, action, onPress, onLongPress, hint, testID }: TileProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    return (
        <View style={styles.tile}>
            <Card compact onPress={onPress} onLongPress={onLongPress} accessibilityHint={hint} style={[styles.card, action ? styles.withAction : null, control ? styles.withControl : null]} testID={testID}>
                <Text style={styles.title}>{title}</Text>
                {control ? <View style={styles.controlSpace} /> : <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>}
                <View style={styles.noteRow}>
                    {noteIcon}
                    <Text style={[styles.note, noteAccent ? styles.noteAccent : null]} numberOfLines={1}>{note}</Text>
                </View>
            </Card>
            {/* Beside the card's own press area, not in it: a button in a button is none on the web. */}
            {action ? <View style={styles.action}>{action}</View> : null}
            {control ? <View style={styles.control} pointerEvents="box-none">{control}</View> : null}
        </View>
    );
};

/** Props of {@link TodayTile}. */
export interface TodayTileProps {
    /** The kcal eaten today and the day's target. */
    calories: number;
    target: number;
    onPress: () => void;
}

/**
 * Today as a tile: the calories eaten against the target. A tap opens the planner.
 * @param props - Component props, see {@link TodayTileProps}
 * @returns The tile
 */
export const TodayTile = ({ calories, target, onPress }: TodayTileProps): ReactElement => {
    const { t, language } = useTranslations(strings);
    const number = (value: number): string => Math.round(value).toLocaleString(language);
    return <Tile title={t('today')} value={number(calories)} note={t('caloriesOf', { target: number(target) })} onPress={onPress} testID="today-tile" />;
};

/** Props of {@link WaterTile}. */
export interface WaterTileProps {
    /** The glasses drunk today, and the day's goal in glasses. */
    glasses: number;
    goal: number;
    onAddGlass: () => void;
    onPress: () => void;
}

/**
 * The water as a tile: the litres drunk, the goal, and a button for one more glass.
 * @param props - Component props, see {@link WaterTileProps}
 * @returns The tile
 */
export const WaterTile = ({ glasses, goal, onAddGlass, onPress }: WaterTileProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const reached = glasses >= goal;
    return (
        <Tile
            title={t('water')}
            value={t('litres', { litres: formatLitres(glasses, language) })}
            note={reached ? t('reached') : t('litresOf', { litres: formatLitres(goal, language) })}
            noteAccent={reached}
            action={(
                <IconButton accent haptic onPress={onAddGlass} accessibilityLabel={t('drink', { ml: WATER_GLASS_ML })} testID="water-tile-add">
                    <PlusIcon color={colors.onPrimary} size={PLUS_SIZE} />
                </IconButton>
            )}
            onPress={onPress}
            testID="water-tile"
        />
    );
};

/** Props of {@link StressTile}. */
export interface StressTileProps {
    /** Today's level. */
    level: StressLevel;
    onChange: (level: StressLevel) => void;
    onPress: () => void;
}

/**
 * The stress as a tile: five dots to set today's level (#432) and its name. A tap beside them opens the week, today first.
 * @param props - Component props, see {@link StressTileProps}
 * @returns The tile
 */
export const StressTile = ({ level, onChange, onPress }: StressTileProps): ReactElement => {
    const { t } = useTranslations(strings);
    const { t: tScale } = useTranslations(scaleStrings);
    return (
        <Tile
            title={t('stress')}
            control={<StressDots level={level} onChange={onChange} />}
            note={tScale(`level_${level}`)}
            onPress={onPress}
            testID="stress-tile"
        />
    );
};

/** Props of {@link SaunaTile}. */
export interface SaunaTileProps {
    sauna: SaunaState;
    onPress: () => void;
}

/**
 * The sauna as a tile (#433): today's minutes, the heat with the water it costs, and a tick for
 * today. A tap opens the time and temperature to change.
 * @param props - Component props, see {@link SaunaTileProps}
 * @returns The tile
 */
export const SaunaTile = ({ sauna, onPress }: SaunaTileProps): ReactElement => {
    const { t, language } = useTranslations(strings);
    const { minutes, temperature } = sauna.session;
    return (
        <Tile
            title={t('sauna')}
            value={sauna.isOn ? t('minutes', { minutes }) : t('noSauna')}
            note={sauna.isOn ? t('saunaNote', { temperature, litres: formatLitres(sauna.extraGlasses, language) }) : t('notToday')}
            action={<CheckCircle checked={sauna.isOn} onToggle={sauna.toggle} label={t('saunaToday')} testID="sauna-tile-on" />}
            onPress={onPress}
            testID="sauna-tile"
        />
    );
};

/** Props of {@link CaffeineTile}. */
export interface CaffeineTileProps {
    /** The caffeine in the body now, in mg. */
    mgInBody: number;
    /** The earliest bedtime it suggests, or null when it is low enough already. */
    bedtime: Date | null;
    onPress: () => void;
}

/**
 * The caffeine as a tile (#332): what is left and the bedtime it suggests. A tap opens the sheet to log some.
 * @param props - Component props, see {@link CaffeineTileProps}
 * @returns The tile
 */
export const CaffeineTile = ({ mgInBody, bedtime, onPress }: CaffeineTileProps): ReactElement => {
    const { t } = useTranslations(strings);
    const momentLabel = useMomentLabel();
    return (
        <Tile
            title={t('caffeine')}
            value={t('mg', { mg: Math.round(mgInBody) })}
            note={bedtime ? t('bedFrom', { time: momentLabel(bedtime) }) : t('bedAnyTime')}
            onPress={onPress}
            testID="caffeine-tile"
        />
    );
};

/** Props of {@link ActivityTile}. */
export interface ActivityTileProps {
    /** Today's activity; null without a profile. */
    activity: TodaysActivity | null;
    onPress: () => void;
}

/**
 * Today's activity as a tile (#401, #420): the kind of day, or the strenuous hours while every day is the
 * same, and what a change does to the calories. A tap opens the hours to change.
 * @param props - Component props, see {@link ActivityTileProps}
 * @returns The tile
 */
export const ActivityTile = ({ activity, onPress }: ActivityTileProps): ReactElement => {
    const { t, language } = useTranslations(strings);
    const { t: tActivity } = useTranslations(activityStrings);
    const hours = (activity?.hours.stressful ?? 0).toLocaleString(language, { maximumFractionDigits: 1 });
    const describe = (): { value: string; note: string } => {
        if (!activity) return { value: t('noActivity'), note: t('setUp') };
        const note = activity.changed ? t('kcalToday', { change: formatSigned(activity.calorieChange, language, 0) }) : null;
        if (activity.type) return { value: tActivity(activity.type), note: note ?? t('strenuousHours', { hours }) };
        return { value: t('hours', { hours }), note: note ?? t('strenuous') };
    };
    return <Tile title={t('activity')} {...describe()} onPress={onPress} testID="activity-tile" />;
};

/** Props of {@link TrainingTile}. */
export type TrainingTileProps = TodaysTrainingProps;

/**
 * Today's training as a tile (#481): its name and sets, or the next one on a rest day, and a play button
 * that starts it or goes on with it. A tap opens the Training tab; holding the tile opens a sheet to log the
 * training as done, leave it out or train on a rest day.
 * @param props - Component props, see {@link TrainingTileProps}
 * @returns The tile
 */
export const TrainingTile = (props: TrainingTileProps): ReactElement => {
    const { t } = useTranslations(trainingStrings);
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const training = useTodaysTraining(props);
    const [isOpen, setIsOpen] = useState(false);
    const close = (): void => setIsOpen(false);
    const start = training?.action?.isStart ? training.action : null;
    const hasMore = training !== null && training.changes.length > 0;
    return (
        <>
            <Tile
                title={t('title')}
                value={training?.value ?? ''}
                note={training?.note ?? ''}
                noteAccent={training?.isDone}
                action={start ? (
                    <IconButton accent onPress={start.run} accessibilityLabel={start.title} testID="training-tile-play">
                        {/* The triangle's middle of mass, not its box's, belongs in the middle of the circle. */}
                        <View style={styles.play}><PlayIcon color={colors.onPrimary} size={PLUS_SIZE} /></View>
                    </IconButton>
                ) : undefined}
                onPress={() => training?.openTab()}
                onLongPress={hasMore ? () => setIsOpen(true) : undefined}
                hint={hasMore ? t('more') : undefined}
                testID="training-tile"
            />
            <BottomSheet visible={isOpen} onClose={close} testID="training-sheet">
                <SheetHeader title={training?.value ?? ''} subtitle={training?.note} onClose={close} closeTestID="training-sheet-close" />
                <View style={styles.sheet}>{training ? <TrainingToday training={training} onPress={close} /> : null}</View>
            </BottomSheet>
        </>
    );
};

/** Props of {@link WeightTile}. */
export interface WeightTileProps {
    /** Shown until the first weigh-in, in kg. */
    initialWeight: number;
    onPress: () => void;
}

/**
 * The weight as a tile: the latest weigh-in, and an arrow with the change from the one before.
 * A tap opens the page with every weigh-in.
 * @param props - Component props, see {@link WeightTileProps}
 * @returns The tile
 */
export const WeightTile = ({ initialWeight, onPress }: WeightTileProps): ReactElement => {
    const { colors } = useTheme();
    const { t, language } = useTranslations(strings);
    const { currentWeight, change } = useWeightHistory(initialWeight);
    const arrow = change === 0 ? undefined : (
        <View style={{ transform: [{ rotate: change > 0 ? '-90deg' : '90deg' }] }}>
            <ChevronRightIcon color={colors.textSecondary} size={ARROW_SIZE} strokeWidth={3} />
        </View>
    );
    return (
        <Tile
            title={t('weight')}
            value={currentWeight > 0 ? `${currentWeight.toLocaleString(language)} ${t('common:kg')}` : t('noWeight')}
            note={change === 0 ? t('noChange') : t('change', { kg: formatSigned(change, language, 1) })}
            noteIcon={arrow}
            onPress={onPress}
            testID="weight-tile"
        />
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    sheet: {
        paddingHorizontal: PAGE_PADDING,
        paddingBottom: 16,
    },
    play: {
        transform: [{ translateX: 1 }],
    },
    tile: {
        flex: 1,
    },
    card: {
        flex: 1,
        gap: 2,
    },
    // Keeps the texts clear of the button.
    withAction: {
        paddingRight: MIN_TOUCH_TARGET + 20,
    },
    // Title and note are equally high, so the space between them lies in the tile's middle, under the control.
    withControl: {
        justifyContent: 'center',
    },
    controlSpace: {
        height: STRESS_DOTS_HEIGHT,
    },
    control: {
        position: 'absolute',
        left: 14,
        right: 14,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
    },
    title: {
        ...TEXT.label,
        color: colors.textSecondary,
    },
    value: {
        ...TEXT.cardTitle,
        color: colors.text,
    },
    noteRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    note: {
        ...TEXT.label,
        flexShrink: 1,
        color: colors.textMuted,
    },
    noteAccent: {
        color: colors.primaryText,
    },
    action: {
        position: 'absolute',
        right: 14,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
    },
});
