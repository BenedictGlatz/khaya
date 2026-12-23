/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { EXPERIENCE_YEARS, experienceYears, trainingLevel, trainingStart } from '@core/training';
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import Stepper from '@shared/Stepper';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import strings from './TrainingExperienceField.i18n';

/** Props of {@link TrainingExperienceField}. */
export interface TrainingExperienceFieldProps {
    /** When the training began ('YYYY-MM-DD'), or null when never said. */
    since: string | null;
    onChange: (since: string) => void;
}

/**
 * How long the user has done strength training, stepped in years, with the level that follows from it.
 * The first tap on plus starts at zero.
 * @param props - Component props, see {@link TrainingExperienceFieldProps}
 * @returns The field with its heading
 */
const TrainingExperienceField = ({ since, onChange }: TrainingExperienceFieldProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t, language } = useTranslations(strings);
    const today = new Date();
    const years = experienceYears(since, today);
    const level = trainingLevel(since, today);
    const index = EXPERIENCE_YEARS.findIndex(option => option === years);
    const step = (by: 1 | -1): void => {
        const next = EXPERIENCE_YEARS[index + by];
        if (next !== undefined) onChange(trainingStart(next, today));
    };

    return (
        <View>
            <SectionHeader title={t('title')} />
            <Card style={styles.card}>
                <View style={styles.row}>
                    <Text style={styles.label}>{t('strengthTraining')}</Text>
                    <Stepper
                        value={years === null ? '–' : years.toLocaleString(language)}
                        unit={years === null ? undefined : t('years', { count: years })}
                        onDecrease={() => step(-1)}
                        onIncrease={() => step(1)}
                        canDecrease={index > 0}
                        canIncrease={index < EXPERIENCE_YEARS.length - 1}
                        decreaseLabel={t('less')}
                        increaseLabel={t('more')}
                        testID="profile-experience"
                    />
                </View>
                <Text style={styles.hint} testID="profile-level">{level ? t(level) : t('unknown')}</Text>
            </Card>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: { gap: 8 },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    label: { ...TEXT.link, color: colors.text, flexShrink: 1 },
    hint: { ...TEXT.secondary, color: colors.textSecondary },
});

export default TrainingExperienceField;
