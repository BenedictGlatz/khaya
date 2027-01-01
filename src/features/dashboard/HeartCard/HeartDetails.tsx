/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { GOOD_PULSE_MAX, parsePulse } from '@core/utils/heart';
import type { HeartState } from '@features/dashboard/useHeart';
import { useTranslations } from '@i18n/useTranslations';
import type { TabScreenProps } from '@navigation/types';
import Button from '@shared/Button';
import InputField from '@shared/InputField';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY, TEXT } from '@theme/typography';
import PulseLine from './PulseLine';
import TrainingRegularity from './TrainingRegularity';
import strings from './HeartCard.i18n';

const LINE_HEIGHT = 96;

/** Props of {@link HeartDetails}. */
export interface HeartDetailsProps {
    heart: HeartState;
    /** Called before it leads to the training, so that a sheet can close. */
    onLeave?: () => void;
}

/**
 * What the heart card holds, also in the tile's sheet (#556): the average pulse of the last four weeks and where it lies, its line
 * over eight weeks, what helps when it is high, how regularly was trained, and the watch's estimate of the cardio fitness. Without a
 * pulse from the nights there is a field for one counted by hand. It names no illness and gives no diagnosis.
 * @param props - Component props, see {@link HeartDetailsProps}
 * @returns The content
 */
const HeartDetails = ({ heart, onLeave }: HeartDetailsProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const navigation = useNavigation<TabScreenProps<'Dashboard'>['navigation']>();
    const { summary, regularity, restingToday, saveResting } = heart;
    const { level, kind, pulse, week, cardio } = summary;
    const [width, setWidth] = useState(0);
    // What is being typed; null while the field shows what is stored.
    const [typed, setTyped] = useState<string | null>(null);
    const type = (text: string): void => {
        setTyped(text);
        const read = parsePulse(text);
        if (read !== null || text.trim() === '') saveResting(read);
    };
    const isInvalid = typed !== null && typed.trim().length > 1 && parsePulse(typed) === null;

    // One line of advice, and what it means.
    const note = (title: string, hint: string): ReactElement => (
        <View>
            <Text style={styles.noteTitle} testID="heart-note">{title}</Text>
            <Text style={styles.noteHint}>{hint}</Text>
        </View>
    );
    const advice = (): ReactElement | null => {
        switch (level) {
            case 'good': return null;
            case 'none': return note(t('none'), t('noneHint'));
            case 'measuring': return note(t(kind === 'asleep' ? 'measuringAsleep' : 'measuringResting'), t('measuringHint'));
            case 'high': return (
                <View style={styles.advice}>
                    {regularity?.isRegular ? note(t('highRegularTitle'), t('highRegularHint')) : (
                        <>
                            {note(t('highTitle'), t('highHint'))}
                            <Button
                                title={t('toTraining')}
                                onPress={() => {
                                    onLeave?.();
                                    navigation.navigate('Training');
                                }}
                                variant="secondary"
                                compact
                                testID="heart-to-training"
                            />
                        </>
                    )}
                    <Text style={styles.muted}>{t('doctor')}</Text>
                </View>
            );
        }
    };
    const advised = advice();
    const levelText = level === 'measuring' ? t('measuring', { week }) : t(level);
    const cardioNote = (): string => {
        if (!cardio || cardio.weeks === 0) return '';
        if (cardio.change === 0) return t('cardioSame', { weeks: cardio.weeks });
        return t(cardio.change > 0 ? 'cardioMore' : 'cardioLess', { change: Math.abs(cardio.change), weeks: cardio.weeks });
    };

    return (
        <View style={styles.content}>
            {pulse === null ? null : (
                <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
                    <View style={styles.figures}>
                        <Text style={styles.pulse} testID="heart-pulse">{pulse}</Text>
                        <Text style={styles.kind}>{t(kind)}</Text>
                        <Text style={[styles.level, level === 'good' ? styles.good : null, level === 'high' ? styles.high : null]} testID="heart-level">{levelText}</Text>
                    </View>
                    <View style={styles.line} accessible accessibilityLabel={t('chart')}>
                        {width > 0 ? <PulseLine summary={summary} width={width} height={LINE_HEIGHT} strokeWidth={3} /> : null}
                        <Text style={styles.range}>{t('range', { max: GOOD_PULSE_MAX[kind] })}</Text>
                    </View>
                    <View style={styles.ends}>
                        <Text style={styles.muted}>{t('weeksAgo')}</Text>
                        <Text style={styles.muted}>{t('today')}</Text>
                    </View>
                </View>
            )}
            {advised ? <View style={pulse === null ? null : styles.divided}>{advised}</View> : null}
            {kind === 'resting' ? (
                <InputField
                    label={t('enter')}
                    value={typed ?? (restingToday === null ? '' : String(restingToday))}
                    onChangeText={type}
                    keyboardType="number-pad"
                    selectTextOnFocus
                    error={isInvalid ? t('invalid') : undefined}
                    testID="heart-resting"
                />
            ) : null}
            {regularity ? <View style={styles.divided}><TrainingRegularity regularity={regularity} /></View> : null}
            {cardio ? (
                <View style={[styles.divided, styles.cardio]}>
                    <View style={styles.cardioTexts}>
                        <Text style={styles.noteTitle}>{t('cardio')}</Text>
                        <Text style={styles.muted}>{t('cardioSource')}</Text>
                    </View>
                    <View style={styles.cardioFigures}>
                        <Text style={styles.cardioValue} testID="heart-cardio">{cardio.value}</Text>
                        <Text style={[styles.muted, cardio.change > 0 ? styles.good : null]}>{cardioNote()}</Text>
                    </View>
                </View>
            ) : null}
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    content: {
        gap: 14,
    },
    figures: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 8,
    },
    pulse: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 32,
        lineHeight: 37,
        color: colors.text,
    },
    kind: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    level: {
        ...TEXT.label,
        marginLeft: 'auto',
        color: colors.textSecondary,
    },
    good: {
        color: colors.primaryText,
    },
    high: {
        color: colors.warningText,
    },
    line: {
        height: LINE_HEIGHT,
        marginTop: 14,
        marginBottom: 6,
    },
    range: {
        ...TEXT.label,
        position: 'absolute',
        left: 8,
        bottom: 5,
        color: colors.textSecondary,
    },
    ends: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    divided: {
        borderTopWidth: 1.5,
        borderTopColor: colors.line,
        paddingTop: 14,
    },
    advice: {
        gap: 12,
    },
    noteTitle: {
        ...TEXT.listItem,
        color: colors.text,
    },
    noteHint: {
        ...TEXT.secondary,
        color: colors.textSecondary,
    },
    muted: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    cardio: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    cardioTexts: {
        flex: 1,
    },
    cardioFigures: {
        alignItems: 'flex-end',
    },
    cardioValue: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 22,
        lineHeight: 26,
        color: colors.text,
    },
});

export default HeartDetails;
