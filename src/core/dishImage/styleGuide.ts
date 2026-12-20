/**
 * The house style of dish pictures in words (#288), as Claude reads it through
 * `get_dish_image_style` and, in short, in the description of `set_dish_image`.
 */
import { DISH_IMAGE_MAX_ELEMENTS, DISH_IMAGE_MAX_LENGTH, DISH_IMAGE_VIEW_BOX } from './validateDishImage';

/** The style rules, one per line. */
export const DISH_IMAGE_STYLE_RULES: readonly string[] = Object.freeze([
    `viewBox="${DISH_IMAGE_VIEW_BOX}"; keep the motif within about 6 to 42 on both axes. The app draws the round background, not the SVG.`,
    'Draw what makes the dish recognisable (bowl, pan, toast, glass, fruit ...). A vessel is not required.',
    'Flat fills, no gradients, no outlines around shapes. Strokes only for details (steam, chopsticks, stripes), stroke-width 1.4 to 2.6 with stroke-linecap="round".',
    'A slight view from the front and above, as in the references: soft round shapes, small dots as ingredient details.',
    `At most ${DISH_IMAGE_MAX_ELEMENTS} elements and ${DISH_IMAGE_MAX_LENGTH / 1024} KB. No text, no faces.`,
    'Colours only from the palette, or none.',
    'Elements: svg, g, path, circle, ellipse, rect, line, polyline, polygon. Transforms: translate, rotate, scale.',
]);

/** The rules in one line, for a tool description. */
export const DISH_IMAGE_STYLE_SUMMARY =
    `SVG with viewBox="${DISH_IMAGE_VIEW_BOX}", motif within 6..42, flat palette fills, no gradients, outlines, text or faces, `
    + `detail strokes 1.4-2.6 wide and round, at most ${DISH_IMAGE_MAX_ELEMENTS} elements and ${DISH_IMAGE_MAX_LENGTH / 1024} KB.`;
