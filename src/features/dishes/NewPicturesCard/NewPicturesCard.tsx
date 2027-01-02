/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import type { Dish } from '@core/storage/types';
import Button from '@shared/Button';
import Card from '@shared/Card';
import DishAvatar from '@shared/DishAvatar';
import IconButton from '@shared/IconButton';
import type { MealArtKind } from '@shared/MealArt';
import { CheckIcon, ChevronRightIcon, CloseIcon } from '@shared/icons';
import strings from './NewPicturesCard.i18n';

const ICON_SIZE = 20;

/** Props of {@link NewPicturesCard}. */
export interface NewPicturesCardProps {
    /** The dishes with a new picture waiting. */
    dishes: readonly Dish[];
    /** The meal whose drawing stands for a dish that has no picture yet. */
    kindOf: (dish: Dish) => MealArtKind;
    /** Takes or discards the new pictures of some dishes. */
    onAnswer: (ids: number[], take: boolean) => void;
}

/**
 * The pictures Claude drew that wait for the user's yes (#290), at the top of the dishes: each
 * dish's old picture beside the new one, to take or discard, and all at once when there are several.
 * @param props - Component props, see {@link NewPicturesCardProps}
 * @returns The card, or null when no picture waits
 */
const NewPicturesCard = ({ dishes, kindOf, onAnswer }: NewPicturesCardProps): ReactElement | null => {
    const { colors } = useTheme();
    const styles = createStyles(colors);
    const { t } = useTranslations(strings);
    if (dishes.length === 0) return null;

    return (
        <Card style={styles.card} testID="new-pictures">
            <View>
                <Text style={styles.title}>{t('title')}</Text>
                <Text style={styles.hint}>{t('hint')}</Text>
            </View>
            {dishes.map(dish => (
                <View key={dish.id} style={styles.row}>
                    <View style={styles.old}>
                        <DishAvatar name={dish.name} image={dish.image} kind={kindOf(dish)} />
                    </View>
                    <View style={styles.arrow}>
                        <ChevronRightIcon color={colors.textMuted} size={ICON_SIZE} />
                    </View>
                    <DishAvatar name={dish.name} image={dish.pendingImage} kind={kindOf(dish)} />
                    <Text style={styles.name} numberOfLines={2}>{dish.name}</Text>
                    <IconButton onPress={() => onAnswer([dish.id], false)} accessibilityLabel={t('discard', { name: dish.name })} testID={`new-picture-discard-${dish.id}`}>
                        <CloseIcon color={colors.text} size={ICON_SIZE} />
                    </IconButton>
                    <IconButton accent onPress={() => onAnswer([dish.id], true)} accessibilityLabel={t('take', { name: dish.name })} testID={`new-picture-take-${dish.id}`}>
                        <CheckIcon color={colors.onPrimary} size={ICON_SIZE} />
                    </IconButton>
                </View>
            ))}
            {dishes.length > 1 ? (
                <Button compact title={t('takeAll')} onPress={() => onAnswer(dishes.map(dish => dish.id), true)} testID="new-pictures-take-all" />
            ) : null}
        </Card>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    card: {
        gap: 14,
    },
    title: {
        ...TEXT.listItem,
        color: colors.text,
    },
    hint: {
        ...TEXT.label,
        color: colors.textSecondary,
        marginTop: 2,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    // The picture to be replaced steps back behind the new one.
    old: {
        opacity: 0.6,
    },
    // Keeps its size beside a long name.
    arrow: {
        flexShrink: 0,
    },
    name: {
        ...TEXT.link,
        flex: 1,
        // A long name breaks instead of pushing the buttons out of the card.
        minWidth: 0,
        color: colors.text,
    },
});

export default NewPicturesCard;
