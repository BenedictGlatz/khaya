import type { BodyPart } from '@core/training';

/** The size of one figure's drawing area. */
export const FIGURE = { width: 100, height: 210 } as const;

/** A figure is drawn as its right half, from the middle at x = 50, and mirrored for the left one. */
export const BODY_HALF = 'M50 22 L55 22 C55 31 58 34 64 36 C73 38 78 42 79 50 C80 58 82 64 83 72 C85 82 88 92 90 102 C92 107 92 113 89 115 C86 116 84 112 83 107 '
    + 'C80 98 76 88 74 80 C72 74 71 68 70 62 C70 72 67 80 66 88 C66 94 70 100 71 108 C73 124 71 140 69 150 C71 160 71 172 67 186 C66 194 67 199 70 205 '
    + 'L60 205 C58 196 57 180 56.5 170 C56 162 57 156 56 148 C55 136 53 124 51 114 L50 114 Z';

/** The head, in the middle. */
export const HEAD = { cx: 50, cy: 14, rx: 8.5, ry: 11 } as const;

/** One muscle area of the right half. */
export interface MuscleShape {
    part: BodyPart;
    path: string;
}

const SHOULDER: MuscleShape = { part: 'shoulders', path: 'M63 37.5 C72 38 77.5 43 77.5 51 C77.5 54 75 55.5 73 54.5 C71 48 68 43 62 40 Z' };
const FOREARM: MuscleShape = { part: 'forearms', path: 'M76 77 C79 75 82 77 83 81 C85 88 87 95 87.5 101 L84 102.5 C81 95 77 86 76 77 Z' };
const UPPER_ARM = 'M72 57 C75 56 78.5 58 79.5 64 C80.5 70 79.5 73.5 77 74 C74 73 72 67 71.5 61 Z';

/** The muscles seen from the front. */
export const FRONT: readonly MuscleShape[] = [
    { part: 'back', path: 'M55.5 30 C56.5 33 59 35 62 36.5 L56 37 C55 35 55 32 55.5 30 Z' },
    SHOULDER,
    { part: 'chest', path: 'M50.8 41 C55 38.5 62 40 66 44 C69.5 48 70 54 67 57 C62 61 54 60 50.8 57 Z' },
    { part: 'biceps', path: UPPER_ARM },
    FOREARM,
    { part: 'abs', path: 'M50.8 61 L57 62.5 Q59.5 63 59.5 66 L59.5 71 L50.8 71 Z' },
    { part: 'abs', path: 'M50.8 72.5 L59.5 72.5 L59.5 82 L50.8 82 Z' },
    { part: 'abs', path: 'M50.8 83.5 L59.5 83.5 C59.5 92 57 102 50.8 108 Z' },
    { part: 'abs', path: 'M61.5 62.5 L68 60 C68 70 65 79 64 88 L64.5 94 L60.5 98 C61.5 86 61.5 74 61.5 62.5 Z' },
    { part: 'quads', path: 'M58.5 109 C61 105 65 102 68.5 101 C71.5 116 71 132 68 144 C65 148 60.5 148 58.5 144 C56.5 132 56.5 120 58.5 109 Z' },
    { part: 'otherLegs', path: 'M51.5 112 L56.8 109 C55 118 55 126 56 136 C53.5 129 52 121 51.5 112 Z' },
    { part: 'otherLegs', path: 'M66 153 C69.5 160 69.5 172 65.5 184 C63.5 176 63.5 163 66 153 Z' },
    { part: 'otherLegs', path: 'M58.5 154 C60.5 163 61 174 60.5 183 C58.5 177 57.5 164 58.5 154 Z' },
];

/** The muscles seen from the back. */
export const BACK: readonly MuscleShape[] = [
    SHOULDER,
    { part: 'back', path: 'M50.8 28 L55 29 C56 33 59 35.5 62 37 C61 43 57 50 55 58 L50.8 72 Z' },
    { part: 'back', path: 'M62.5 42 C67 44 70 49 71 55 C68 53 62 52 57.5 55 C59 50 61 46 62.5 42 Z' },
    { part: 'back', path: 'M56.5 57.5 C61 54.5 66 55 69 58.5 C69 69 66.5 78 64.5 85 C60 82 55 78 52.5 74 Z' },
    { part: 'back', path: 'M50.8 77 C55 81 59 84.5 64 87.5 L64.5 93 C59 92.5 55 94 50.8 97 Z' },
    { part: 'triceps', path: UPPER_ARM },
    FOREARM,
    { part: 'glutes', path: 'M50.8 100 C56 95 63 95 68.5 99 C72 106 71 114 67 117 C61 120 54 119 50.8 114 Z' },
    { part: 'hamstrings', path: 'M54 120.5 C59 122 65 121.5 70 118.5 C71 128 70 138 68 147 C65 144 60 144 57.5 147 C55.5 138 54.5 128 54 120.5 Z' },
    { part: 'otherLegs', path: 'M58.5 151 C61 148 66 149 68 153 C70.5 162 69 172 66 181 C63 183 61 182 59.5 179 C57.5 168 57 159 58.5 151 Z' },
];
