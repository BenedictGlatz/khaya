/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ISODate } from '@core/storage/types';
import type { TickCardKey } from '@core/utils/tickCards';
import { useMissedPoints } from '@features/dashboard/useMissedPoints';
import { useSmokeFreeBonus } from '@features/dashboard/useSmokeFreeBonus';
import { useTick } from '@features/dashboard/useTick';
import { useTranslations } from '@i18n/useTranslations';
import Button from '@shared/Button';
import Card from '@shared/Card';
import CheckCircle from '@shared/CheckCircle';
import SectionHeader from '@shared/SectionHeader';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { TickArt } from './tickArt';
import strings from './TickCard.i18n';

/** Props of {@link TickCard} and its tile. */
export interface TickCardProps {
    card: TickCardKey;
    today: ISODate;
    /** Whether the card ticks itself off until the user says no (#565). */
    isPassive: boolean;
    /** Opens the card's settings. */
    onOpenSettings: () => void;
}

/**
 * One of Start's cards that are one tick a day (#557, #568): time with friends or family, sunscreen, or a smoke-free day. The
 * drawing is in full colour once the day counts. A day without is never shown as a failure.
 * @param props - Component props, see {@link TickCardProps}
 * @returns The card
 */
const TickCard = ({ card, today, isPassive, onOpenSettings }: TickCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const { state, wasMissedBefore, toggle, miss } = useTick(today, card, isPassive);
    const isOn = state === 'done' || state === 'assumed';
    const isSmoking = card === 'smoking';
    const missedPoints = useMissedPoints(today);
    // Without blame: what the day would have given, and that tomorrow counts again.
    const wouldHaveBeen = isSmoking && state === 'missed' ? missedPoints : null;
    const bonus = useSmokeFreeBonus(today);
    const statusOf = (): string => {
        if (isSmoking && isOn && bonus !== null) return t('bonus', { count: bonus });
        switch (state) {
            case 'assumed': return t('assumed');
            case 'open': return t(`${card}Open`);
            case 'missed': return t(wouldHaveBeen === null ? `${card}Missed` : 'treeTomorrow');
            case 'done': return isSmoking && wasMissedBefore ? t('smokingAgain') : t(`${card}Done`);
        }
    };

    return (
        <View testID={`${card}-card`}>
            <SectionHeader title={t(card)} actionLabel={t('settings')} onAction={onOpenSettings} actionTestID={`${card}-settings`} />
            <Card style={styles.card}>
                <View style={styles.row}>
                    <TickArt card={card} isOn={isOn} skin={colors.primary} />
                    <View style={styles.texts}>
                        <Text style={styles.label}>{wouldHaveBeen === null ? t(isSmoking && state === 'missed' ? 'smoked' : `${card}Tick`) : t('wouldHaveBeen', { count: wouldHaveBeen })}</Text>
                        <Text style={[styles.status, state === 'done' ? styles.done : null]} testID={`${card}-status`}>{statusOf()}</Text>
                    </View>
                    <CheckCircle
                        checked={isOn}
                        onToggle={toggle}
                        label={t(`${card}Tick`)}
                        size="large"
                        isAssumed={state === 'assumed'}
                        quiet={state === 'missed'}
                        testID={`${card}-tick`}
                    />
                </View>
                {/* An open circle alone would leave no way to say no. */}
                {isSmoking && state === 'open' ? <Button title={t('smoked')} onPress={miss} variant="secondary" compact testID="smoking-smoked" /> : null}
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 14,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    texts: {
        flex: 1,
        gap: 4,
    },
    label: {
        ...TEXT.listItem,
        color: colors.text,
    },
    status: {
        ...TEXT.label,
        color: colors.textMuted,
    },
    done: {
        color: colors.primaryText,
    },
});

export default TickCard;
