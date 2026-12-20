import React, { useMemo } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { SvgXml } from 'react-native-svg';
import { validateDishImage } from '@core/dishImage';

/**
 * Whether a dish has a picture that will be drawn, so its caller can give it
 * the round background a picture takes rather than the placeholder's.
 * @param image - The dish's picture as stored
 * @returns True for a picture that passes the check
 */
export const hasDishImage = (image: string | null | undefined): boolean => Boolean(image) && validateDishImage(image ?? '').ok;

/** Props of {@link DishImage}. */
export interface DishImageProps {
    /** The dish's picture as stored (an SVG Claude drew), or null for none. */
    image: string | null | undefined;
    /** Width and height in points. */
    size: number;
    /** What shows without a picture, or with one that does not pass the check: the meal's art or a letter. */
    fallback: ReactNode;
    testID?: string;
}

/**
 * A dish's own picture (#288, ADR 0025), drawn by Claude over MCP, inside the
 * round background its caller gives it. The picture is checked once more
 * before it is drawn; without a valid one the caller's placeholder shows, as
 * before pictures existed.
 * @param props - Component props, see {@link DishImageProps}
 * @returns The picture, or the placeholder
 */
const DishImage = ({ image, size, fallback, testID }: DishImageProps): ReactElement => {
    // Checking parses the SVG, so it runs only when the picture changes.
    const checked = useMemo(() => (image ? validateDishImage(image) : null), [image]);
    if (!checked?.ok) return <>{fallback}</>;
    return (
        <SvgXml
            xml={checked.svg}
            width={size}
            height={size}
            testID={testID}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
        />
    );
};

export default DishImage;
