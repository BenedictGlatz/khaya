/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { ISODate } from '@core/storage/types';
import { useTodaysTraining } from '@features/dashboard/useTodaysTraining';
import { useTranslations } from '@i18n/useTranslations';
import type { TabScreenProps } from '@navigation/types';
import Button from '@shared/Button';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './TrainingCard.i18n';

/** Props of {@link TrainingCard}. */
export interface TrainingCardProps {
    /** Today, as 'YYYY-MM-DD'. */
    today: ISODate;
}

/**
 * Start's optional training card (#481): what the plan in use has for today's weekday, with a button
 * that opens it or goes on with the workout under way.
 * @param props - Component props, see {@link TrainingCardProps}
 * @returns The card
 */
const TrainingCard = ({ today }: TrainingCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const navigation = useNavigation<TabScreenProps<'Dashboard'>['navigation']>();
    const training = useTodaysTraining(today);
    return (
        <View testID="training-card">
            <SectionHeader title={t('title')} actionLabel={t('toPlan')} onAction={() => navigation.navigate('Training')} actionTestID="training-card-plan" />
            <Card style={styles.card}>
                <View>
                    <Text style={styles.name} testID="training-card-name">{training?.value ?? ''}</Text>
                    <Text style={[styles.note, training?.isDone ? styles.done : null]} testID="training-card-note">{training?.note ?? ''}</Text>
                </View>
                {training?.action ? <Button title={training.action} onPress={training.open} testID="training-card-open" /> : null}
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 12 },
    name: { ...TEXT.cardTitle, color: colors.text },
    note: { ...TEXT.secondary, color: colors.textSecondary },
    done: { color: colors.primaryText },
});

export default TrainingCard;
