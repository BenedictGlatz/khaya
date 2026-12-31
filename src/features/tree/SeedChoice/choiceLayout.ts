// Where everything stands while a seed is chosen, worked out from the room there is. All in points.

/** The room for the choice: everything above the bottom bar. */
export interface ChoiceRoom {
    width: number;
    height: number;
    /** The status bar's height; the texts at the top begin below it. */
    top: number;
}

/** A square or a box on the screen. */
export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

// Rooms up to this height get smaller texts and buttons.
const LOW_ROOM = 700;
// The sack at the end: small and clear of the seeds. Its width by the room's and at most by the large sack's, the gap
// to the seeds' light by the room's height.
const SMALL_SACK = { ofWidth: 0.3, ofLarge: 0.58, gapOfHeight: 0.05 };
// The lower edge of the sack's shadow in its drawing, measured by the width.
const SHADOW_OF_WIDTH = 322 / 300;
// What the texts need: three lines of the intro, and the button to plant with the two lines below it.
const INTRO_HEIGHT = 105;
const PLANT_HEIGHT = 127;
const SACK_RATIO = 330 / 300;
// Where the sack touches the ground in its drawing, measured by the width.
const GROUND_OF_WIDTH = 1.03;
const SEED_OF_WIDTH = 0.46;
const SEED_OF_HEIGHT = 0.245;
// The page's own back button stands in the upper left corner; the longer text keeps clear of it.
const BELOW_BACK_BUTTON = 60;

const square = (middleX: number, middleY: number, size: number): Box => ({ x: middleX - size / 2, y: middleY - size / 2, width: size, height: size });

/**
 * Whether the room is so low that texts and buttons are smaller.
 * @param room - The room
 * @returns True for a low one
 */
export const isLowRoom = (room: ChoiceRoom): boolean => room.height <= LOW_ROOM;

/** The first scene: the sack, and the three seeds below it once it is open. */
export interface SackLayout {
    closed: Box;
    /** While the seeds come out, the sack is large. */
    open: Box;
    /** Afterwards it stands small above them. */
    small: Box;
    /** The seeds in the order they come out: left, right, and below the two. */
    seeds: readonly [Box, Box, Box];
    /** The middle of the sack's opening, where the seeds come from. */
    mouth: { x: number; y: number };
    introTop: number;
    questionTop: number;
    hintTop: number;
    secondHintBottom: number;
}

/**
 * Lays out the sack and its seeds.
 * @param room - The room there is
 * @returns Where everything stands
 */
export const layOutSack = (room: ChoiceRoom): SackLayout => {
    const { width, top } = room;
    // All of it stands below the status bar.
    const height = room.height - top;
    const closedWidth = Math.min(width * 0.76, height * 0.4);
    // The seeds stand in a triangle, so their rings of light do not cross.
    const seed = Math.min(width * SEED_OF_WIDTH, height * SEED_OF_HEIGHT);
    const aside = Math.min(width * 0.25, seed * 0.56);
    const row = top + height * 0.5;
    // The large sack stands above where the seeds will lie, and keeps clear of the question.
    const openGround = row - seed / 2 - 14;
    const openWidth = Math.min(width * 0.6, ((openGround - top - height * 0.045 - 50) * 300) / 279);
    const smallWidth = Math.min(width * SMALL_SACK.ofWidth, openWidth * SMALL_SACK.ofLarge);
    const sackAt = (sackWidth: number, y: number): Box => ({ x: (width - sackWidth) / 2, y, width: sackWidth, height: sackWidth * SACK_RATIO });
    const open = sackAt(openWidth, openGround - openWidth * GROUND_OF_WIDTH);
    const below = row + Math.sqrt(Math.max(0, seed * seed * 1.03 - aside * aside));
    const introTop = Math.max(BELOW_BACK_BUTTON, height * 0.08) + top;
    // In a low room the sack makes way for the text above it.
    const closedTop = Math.max(top + height * 0.25, introTop + INTRO_HEIGHT);
    return {
        closed: { x: (width - closedWidth) / 2, y: closedTop, width: closedWidth, height: closedWidth * SACK_RATIO },
        open,
        small: sackAt(smallWidth, row - seed / 2 - height * SMALL_SACK.gapOfHeight - smallWidth * SHADOW_OF_WIDTH),
        seeds: [square(width / 2 - aside, row, seed), square(width / 2 + aside, row, seed), square(width / 2, below, seed)],
        mouth: { x: width / 2, y: open.y + openWidth * 0.5 },
        introTop,
        questionTop: height * 0.045 + top,
        hintTop: Math.max(top + height * 0.69, closedTop + closedWidth * SACK_RATIO + 4),
        secondHintBottom: height * 0.04,
    };
};

/** The second scene: a seed in its world, with the later tree behind it. */
export interface WorldLayout {
    seed: Box;
    silhouette: Box;
    nameTop: number;
    /** The buttons to the other two seeds. */
    others: readonly [Box, Box];
}

// The silhouettes are drawn 800 wide and 2300 high, their upper edge 400 above the drawing. This part must be on the screen.
const SILHOUETTE = { width: 800, height: 2300, above: 400, left: 100, right: 710, top: 158, bottom: 1060 };
const OTHERS_GAP = 28;

/**
 * Lays out a seed's world. All three lie the same, so changing between them moves nothing.
 * @param room - The room there is
 * @returns Where everything stands
 */
export const layOutWorld = (room: ChoiceRoom): WorldLayout => {
    const { width, height, top } = room;
    const isLow = isLowRoom(room);
    const size = Math.min(width * 0.62, height * 0.29);
    const button = isLow ? 54 : 64;
    const gap = isLow ? 2 : 8;
    // The button to plant is never covered: in a very low room the seeds move up.
    const middle = Math.min(height * (isLow ? 0.575 : 0.585), height - PLANT_HEIGHT - button - gap - size / 2);
    const head = (isLow ? 62 : 82) + top;
    const foot = height * 0.29;
    const { left, right, top: upper, bottom: lower } = SILHOUETTE;
    const scale = Math.max(width / SILHOUETTE.width, Math.min(width / (right - left), (height - head - foot - 8) / (lower - upper)));
    const free = Math.max(8, Math.min(height * 0.03, (height - head - foot - (lower - upper) * scale) * 0.4));
    const othersTop = middle + size / 2 + gap;
    return {
        seed: square(width / 2, middle, size),
        silhouette: {
            x: Math.min(0, Math.max(width - SILHOUETTE.width * scale, width / 2 - ((left + right) / 2) * scale)),
            y: head + free - upper * scale - SILHOUETTE.above * scale,
            width: SILHOUETTE.width * scale, height: SILHOUETTE.height * scale,
        },
        nameTop: height * 0.04 + top,
        others: [
            { x: width / 2 - OTHERS_GAP / 2 - button, y: othersTop, width: button, height: button },
            { x: width / 2 + OTHERS_GAP / 2, y: othersTop, width: button, height: button },
        ],
    };
};

/**
 * Puts things into a random order, each order as likely as any other.
 * @param things - The things
 * @param random - Gives a number from 0 up to 1
 * @returns The same things, shuffled
 */
export const shuffled = <Thing>(things: readonly Thing[], random: () => number = Math.random): Thing[] => {
    const rest = [...things];
    const result: Thing[] = [];
    while (rest.length) result.push(...rest.splice(Math.floor(random() * rest.length), 1));
    return result;
};
