/**
 * The four dish pictures every new one should look like (#288): the house
 * style in examples. The MCP tool `get_dish_image_style` hands them to Claude,
 * and the validator's tests require that they pass.
 */

/** A reference picture: what it shows, and its SVG. */
export interface DishImageReference {
    dish: string;
    svg: string;
}

/** The reference pictures: muesli in a bowl, protein bread, noodles, a shake. */
export const DISH_IMAGE_REFERENCES: readonly DishImageReference[] = Object.freeze([
    {
        dish: 'Muesli',
        svg: '<svg viewBox="0 0 48 48"><path d="M9 25 C 10 18 16 15 20 17 C 23 13 30 13 33 17 C 37 15 41 19 39 25 Z" fill="#E2B067"/><circle cx="15" cy="21" r="1.6" fill="#B9773A"/><circle cx="21" cy="18.5" r="1.5" fill="#B9773A"/><circle cx="35" cy="21.5" r="1.4" fill="#B9773A"/><path d="M25 20 C 27 14.5 33 14.5 32 20 C 31 23 27 24 25 20 Z" fill="#EF6B6B"/><circle cx="28.3" cy="19.4" r="0.7" fill="#FBE3B0"/><path d="M7 25 H41 C 41 34.5 33 41 24 41 C 15 41 7 34.5 7 25 Z" fill="#EEDFC4"/><path d="M9.6 30.5 C 16 32.2 32 32.2 38.4 30.5" fill="none" stroke="#7FA9DB" stroke-width="2.6" stroke-linecap="round"/></svg>',
    },
    {
        dish: 'Protein bread',
        svg: '<svg viewBox="0 0 48 48"><path d="M10 22 C 6 12 14 7 20 9 C 22 6 30 6 32 9 C 38 7 44 13 38 22 V39 C 38 40.4 37 41 36 41 H12 C 11 41 10 40.4 10 39 Z" fill="#C68845"/><path d="M13.2 22 C 10.5 14.5 16 11.5 20.4 12.6 C 22.2 10.3 29.8 10.3 31.6 12.6 C 36 11.5 41.5 14.5 34.8 22 V37.8 H13.2 Z" fill="#F2D7A6"/><path d="M15 21 C 19 17.5 29 17.5 33 21 C 31 25 17 25 15 21 Z" fill="#F6E7B8"/><circle cx="20" cy="21" r="1.2" fill="#7DB66A"/><circle cx="25.5" cy="20.2" r="1.2" fill="#7DB66A"/><circle cx="29" cy="22" r="1" fill="#7DB66A"/><circle cx="18" cy="31" r="0.9" fill="#C68845"/><circle cx="24" cy="33.5" r="0.9" fill="#C68845"/><circle cx="30" cy="30" r="0.9" fill="#C68845"/></svg>',
    },
    {
        dish: 'Noodles',
        svg: '<svg viewBox="0 0 48 48"><path d="M17 13 c -2 -3 2 -4 0 -7 M24 13 c -2 -3 2 -4 0 -7" fill="none" stroke="#BDB6A8" stroke-width="2" stroke-linecap="round"/><path d="M30 23 L 44 9 M 33 24 L 46 12" fill="none" stroke="#9A6B45" stroke-width="2.2" stroke-linecap="round"/><path d="M8 25 C 10 17.5 38 17.5 40 25 Z" fill="#F0C35E"/><path d="M11 23 q3 -3 6 0 t6 0 t6 0 t6 0" fill="none" stroke="#D49A34" stroke-width="1.6" stroke-linecap="round"/><circle cx="18" cy="20.5" r="1.6" fill="#7DB66A"/><circle cx="31" cy="21" r="1.5" fill="#E8665A"/><path d="M6 25 H42 C 42 34.5 34 41 24 41 C 14 41 6 34.5 6 25 Z" fill="#E8665A"/><path d="M9 28.5 H39" stroke="#F49A8F" stroke-width="1.8" stroke-linecap="round"/></svg>',
    },
    {
        dish: 'Shake',
        svg: '<svg viewBox="0 0 48 48"><rect x="17" y="7" width="14" height="7" rx="2.5" fill="#4F86C6"/><rect x="15" y="13" width="18" height="29" rx="6" fill="#CFE3F6"/><rect x="15" y="23" width="18" height="19" rx="6" fill="#F2B8C6"/><rect x="19" y="27" width="10" height="7" rx="2" fill="#FFFFFF" opacity="0.7"/></svg>',
    },
]);
