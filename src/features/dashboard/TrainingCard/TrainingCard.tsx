/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import TrainingToday from '@features/dashboard/TrainingToday';
import { useTodaysTraining } from '@features/dashboard/useTodaysTraining';
import type { TodaysTrainingProps } from '@features/dashboard/useTodaysTraining';
import { useTranslations } from '@i18n/useTranslations';
import type { TabScreenProps } from '@navigation/types';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './TrainingCard.i18n';

/** Props of {@link TrainingCard}. */
export type TrainingCardProps = TodaysTrainingProps;

/**
 * Start's optional training card (#481): what the plan in use has for today, with a button
 * that starts it or goes on with the workout under way, and small ones to say that it is done or left out.
 * A tap on its name opens the Training tab.
 * @param props - Component props, see {@link TrainingCardProps}
 * @returns The card
 */
const TrainingCard = (props: TrainingCardProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    const navigation = useNavigation<TabScreenProps<'Dashboard'>['navigation']>();
    const training = useTodaysTraining(props);
    return (
        <View testID="training-card">
            <SectionHeader title={t('title')} actionLabel={t('toPlan')} onAction={() => navigation.navigate('Training')} actionTestID="training-card-plan" />
            <Card style={styles.card}>
                <Pressable onPress={training?.openTab} accessibilityRole="button" testID="training-card-tab">
                    <Text style={styles.name} testID="training-card-name">{training?.value ?? ''}</Text>
                    <Text style={[styles.note, training?.isDone ? styles.done : null]} testID="training-card-note">{training?.note ?? ''}</Text>
                </Pressable>
                {training ? <TrainingToday training={training} /> : null}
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
