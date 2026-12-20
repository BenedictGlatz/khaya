// The colours a dish picture may use (ADR 0025). Claude draws dish pictures as
// SVG over MCP; a fixed palette keeps them looking like one set. The validator
// in @core/dishImage refuses any other colour. Extend the palette here only.

/** Every colour a dish picture may use, upper-case `#RRGGBB`, each with what it is for. */
export const DISH_IMAGE_PALETTE = Object.freeze({
    // From the existing illustrations.
    '#E2B067': 'oats, granola, golden crust',
    '#B9773A': 'toasted bits, nuts, darker crumbs',
    '#EF6B6B': 'berries, strawberry, red fruit',
    '#FBE3B0': 'light highlight, seeds, cream',
    '#EEDFC4': 'bowl or plate, light ceramic',
    '#7FA9DB': 'blue stripe on a bowl, cool accent',
    '#C68845': 'bread crust, brown baked goods',
    '#F2D7A6': 'bread crumb, light dough',
    '#F6E7B8': 'spread, egg salad, butter',
    '#7DB66A': 'herbs, peas, fresh green',
    '#BDB6A8': 'steam, grey details',
    '#9A6B45': 'chopsticks, wood, dark brown',
    '#F0C35E': 'pasta, noodles, cheese',
    '#D49A34': 'noodle lines, darker yellow',
    '#E8665A': 'red bowl, sauce, tomato red',
    '#F49A8F': 'light red stripe, salmon',
    '#4F86C6': 'lid, blue packaging',
    '#CFE3F6': 'glass, milk, light blue',
    '#F2B8C6': 'strawberry shake, pink',
    '#FFFFFF': 'white highlight, label',
    // Added so more dishes can be drawn.
    '#4E8F4A': 'dark green: broccoli, spinach, cucumber skin',
    '#D9483B': 'tomato, chilli, red pepper',
    '#6B4429': 'chocolate, beans, coffee',
    '#F7D046': 'yellow: egg yolk, corn, banana',
    '#F39A3D': 'orange: carrot, sweet potato, orange',
    '#8E6BBF': 'purple: blueberries, red cabbage, plums',
    '#F7F1E3': 'rice, cream, yoghurt, quark',
} as const);

/** A colour of the dish picture palette. */
export type DishImageColor = keyof typeof DISH_IMAGE_PALETTE;

/** The palette's colours as a set, for the validator's lookups. */
export const DISH_IMAGE_COLORS: ReadonlySet<string> = new Set(Object.keys(DISH_IMAGE_PALETTE));
