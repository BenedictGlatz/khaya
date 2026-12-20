/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { useTranslations } from '@i18n/useTranslations';
import { confirmAlert } from '@core/utils/confirmAlert';
import DishImage, { hasDishImage } from '@shared/DishImage';
import strings from './DishPictureField.i18n';

// The round background of the picture, and the picture in it.
const CIRCLE_SIZE = 72;
const PICTURE_SIZE = 60;

/** Props of {@link DishPictureField}. */
export interface DishPictureFieldProps {
    /** The dish's picture, or null for none. */
    image: string | null;
    /** Called once the user confirmed removing the picture. */
    onRemove: () => void;
}

/**
 * The dish's picture in its sheet (#288): a tap asks whether to remove it.
 * Underneath, a hint that Claude draws pictures; the app has no way to make one.
 * @param props - Component props, see {@link DishPictureFieldProps}
 * @returns The picture and the hint
 */
const DishPictureField = ({ image, onRemove }: DishPictureFieldProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const styles = createStyles(colors);

    return (
        <View style={styles.field}>
            {hasDishImage(image) ? (
                <TouchableOpacity
                    style={styles.circle}
                    onPress={() => confirmAlert(t('removeTitle'), t('removeMessage'), onRemove, t('remove'), { icon: 'trash' })}
                    accessibilityRole="button"
                    accessibilityLabel={t('picture')}
                    testID="dish-picture"
                >
                    <DishImage image={image} size={PICTURE_SIZE} fallback={null} />
                </TouchableOpacity>
            ) : null}
            <Text style={styles.hint}>{t('hint')}</Text>
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    field: {
        alignItems: 'center',
        gap: 10,
        marginBottom: 18,
    },
    circle: {
        width: CIRCLE_SIZE,
        height: CIRCLE_SIZE,
        borderRadius: CIRCLE_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primarySoft,
    },
    hint: {
        ...TEXT.secondary,
        textAlign: 'center',
        color: colors.textMuted,
    },
});

export default DishPictureField;
