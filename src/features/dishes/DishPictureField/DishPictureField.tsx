import React from 'react';
import type { ReactElement } from 'react';
import { TouchableOpacity } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import { confirmAlert } from '@core/utils/confirmAlert';
import { hasDishImage } from '@shared/DishImage';
import DishAvatar from '@shared/DishAvatar';
import type { MealArtKind } from '@shared/MealArt';
import strings from './DishPictureField.i18n';

/** Props of {@link DishPictureField}. */
export interface DishPictureFieldProps {
    /** The dish's picture, or null for none. */
    image: string | null;
    /** The dish's name, whose first letter a snack shows without a picture. */
    name: string;
    /** The meal the dish is usually eaten at, whose drawing it shows without a picture. */
    kind: MealArtKind;
    /** Called once the user confirmed removing the picture. */
    onRemove: () => void;
}

/**
 * The dish's round picture beside its name in the dish form (#288, #243): the picture Claude
 * drew, or its meal's drawing. A tap on a drawn picture asks whether to remove it.
 * @param props - Component props, see {@link DishPictureFieldProps}
 * @returns The picture
 */
const DishPictureField = ({ image, name, kind, onRemove }: DishPictureFieldProps): ReactElement => {
    const { t } = useTranslations(strings);
    if (!hasDishImage(image)) {
        return <DishAvatar name={name} image={null} kind={kind} />;
    }
    return (
        <TouchableOpacity
            onPress={() => confirmAlert(t('removeTitle'), t('removeMessage'), onRemove, t('remove'), { icon: 'trash' })}
            accessibilityRole="button"
            accessibilityLabel={t('picture')}
            testID="dish-picture"
        >
            <DishAvatar name={name} image={image} kind={kind} />
        </TouchableOpacity>
    );
};

export default DishPictureField;
