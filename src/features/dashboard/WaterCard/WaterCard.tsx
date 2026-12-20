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
import Card from '@shared/Card';
import SectionHeader from '@shared/SectionHeader';
import Button from '@shared/Button';
import IconButton from '@shared/IconButton';
import { MinusIcon, PlusIcon } from '@shared/icons';
import WaterDrop from '@features/dashboard/WaterDrop';
import strings from './WaterCard.i18n';

/** Props of {@link WaterCard}. */
export interface WaterCardProps {
    /** The glasses drunk today. */
    glasses: number;
    /** The daily goal in glasses. */
    goal: number;
    onAddGlass: () => void;
    onRemoveGlass: () => void;
    /** Opens the settings where the goal is set. */
    onChangeGoal: () => void;
}

const DROP_WIDTH = 100;
const ML_PER_LITRE = 1000;

/**
 * Start's optional water card (#257): a drop that fills with each glass, the litres drunk against
 * the goal, and buttons for one glass more or back. Tapping the drop drinks a glass too.
 * @param props - Component props, see {@link WaterCardProps}
 * @returns The card
 */
const WaterCard = ({ glasses, goal, onAddGlass, onRemoveGlass, onChangeGoal }: WaterCardProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);
    const reached = glasses >= goal;
    const litres = (count: number): string => ((count * WATER_GLASS_ML) / ML_PER_LITRE)
        .toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 2 });

    return (
        <View testID="water-card">
            <SectionHeader title={t('title')} actionLabel={t('changeGoal')} onAction={onChangeGoal} actionTestID="water-change-goal" />
            <Card style={styles.card}>
                <Pressable
                    onPress={onAddGlass}
                    accessibilityRole="button"
                    accessibilityLabel={t('drink', { ml: WATER_GLASS_ML })}
                    testID="water-drop"
                >
                    <WaterDrop fill={glasses / goal} color={colors.primary} width={DROP_WIDTH} />
                </Pressable>
                <View style={styles.side}>
                    <View style={styles.figures}>
                        <Text style={styles.litres} testID="water-litres">{t('litres', { litres: litres(glasses) })}</Text>
                        <Text style={styles.goal}>{t('ofGoal', { litres: litres(goal) })}</Text>
                        <Text style={[styles.note, reached ? styles.noteReached : null]} testID="water-note">
                            {reached ? t('reached') : t('progress', { glasses, goal, ml: WATER_GLASS_ML })}
                        </Text>
                    </View>
                    <View style={styles.buttons}>
                        <IconButton onPress={onRemoveGlass} accessibilityLabel={t('undo')} disabled={glasses === 0} testID="water-remove">
                            <MinusIcon color={colors.textSecondary} size={20} />
                        </IconButton>
                        <Button
                            title={t('glass')}
                            onPress={onAddGlass}
                            compact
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
