/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { FONT_FAMILY } from '@theme/typography';
import { SMALL_EDGE_WIDTH } from '@theme/surfaces';
import MealArt from '@shared/MealArt';
import type { MealArtKind } from '@shared/MealArt';
import DishImage, { hasDishImage } from '@shared/DishImage';

// Sizes from the design: the round frame and the drawing inside it.
const CIRCLE_SIZE = 48;
const ART_SIZE = 36;

/** Props of {@link DishAvatar}. */
export interface DishAvatarProps {
    /** The dish's name: a snack or supplement without a picture shows its first letter. */
    name: string;
    /** The dish's own picture (ADR 0025), if it has one. */
    image: string | null | undefined;
    /** The meal it stands for, whose drawing is shown when the dish has no picture. */
    kind: MealArtKind;
    /** testID of the dish's own picture, when one is drawn. */
    imageTestID?: string;
}

/**
 * A dish in its round frame (#243), wherever dishes are listed: the dish's own
 * picture if Claude drew one, else the drawing of its meal. A snack is anything
 * from a shake to a banana, and supplements come in rows, so without a picture they show
 * their first letter, which says more than a drawing.
 * @param props - Component props, see {@link DishAvatarProps}
 * @returns The round picture
 */
const DishAvatar = ({ name, image, kind, imageTestID }: DishAvatarProps): ReactElement => {
    const { colors } = useTheme();
    const styles = createStyles(colors);

    if (hasDishImage(image)) {
        return (
            <View style={styles.circle}>
                <DishImage image={image} size={ART_SIZE} fallback={null} testID={imageTestID} />
            </View>
        );
    }
    if (kind === 'snack' || kind === 'supplements') {
        return (
            <View style={[styles.circle, styles.letterCircle]}>
                <Text style={styles.letter}>{name.trim().charAt(0).toUpperCase()}</Text>
            </View>
        );
    }
    return (
        <View style={styles.circle}>
            <MealArt kind={kind} size={ART_SIZE} />
        </View>
    );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    circle: {
        width: CIRCLE_SIZE,
        height: CIRCLE_SIZE,
        borderRadius: CIRCLE_SIZE / 2,
        backgroundColor: colors.surfaceLight,
        borderWidth: SMALL_EDGE_WIDTH,
        borderColor: colors.edge,
        alignItems: 'center',
        justifyContent: 'center',
    },
    letterCircle: {
        backgroundColor: colors.primarySoft,
        borderColor: 'transparent',
    },
    letter: {
        fontFamily: FONT_FAMILY.display700,
        fontSize: 20,
        color: colors.primaryText,
    },
});

export default DishAvatar;
