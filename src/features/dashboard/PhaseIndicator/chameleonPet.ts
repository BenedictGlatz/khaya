// The chameleon on the branch being stroked: it closes its eyes, snuggles down, wags its leaf and lets
// little hearts rise for as long as the finger stays and a moment longer. Pure arithmetic in the
// figure's own units (feet on y = 0, up is negative), so it is tested without React.

/** A heart on its way up. */
export interface PetHeart {
    id: number;
    /** How long it has been rising, in seconds. */
    age: number;
    /** Where it started, and how big it is. */
    x: number;
    size: number;
}

/** How the stroking goes. */
export interface PetState {
    clock: number;
    /** How much it enjoys it by now (0 to 1), and how long it goes on without the finger, in seconds. */
    joy: number;
    left: number;
    isHeld: boolean;
    hearts: readonly PetHeart[];
    nextHeart: number;
    heartCount: number;
}

/** What to draw of it. */
export interface PetPose {
    /** For the whole figure: it sinks a little and sways from side to side, its feet staying put. */
    bodyTransform: string;
    /** How far the leaf is turned about its foot, in degrees. */
    leafAngle: number;
    hearts: readonly { id: number; transform: string; opacity: number }[];
}

/** A heart of about 10 units, its middle at 0 0. */
export const HEART_PATH = 'M0 4.6C-6.2 .4 -5.4 -4.6 -2.4 -4.6C-1 -4.6 -.2 -3.7 0 -2.8C.2 -3.7 1 -4.6 2.4 -4.6C5.4 -4.6 6.2 .4 0 4.6Z';

/** Nobody strokes it. */
export const NOT_PETTED: PetState = { clock: 0, joy: 0, left: 0, isHeld: false, hearts: [], nextHeart: 0, heartCount: 0 };

const AFTERGLOW_SECONDS = 1.1;
const HEART_SECONDS = 1.25;
const HEART_EVERY_SECONDS = 0.42;
const JOY_IN = 12;
const JOY_OUT = 5;
// Where the hearts start above its head, one after the other, and how big they are.
const HEART_PLACES = [{ x: 14, size: 1.9 }, { x: 36, size: 1.45 }, { x: -2, size: 1.6 }] as const;
const HEART_START_Y = -84;
const HEART_RISE = 34;

/**
 * The finger comes down on it.
 * @param state - The stroking before
 * @returns With the finger on it; the first heart rises at once
 */
export const startPetting = (state: PetState): PetState => ({
    ...state, isHeld: true, left: AFTERGLOW_SECONDS, nextHeart: Math.min(state.nextHeart, 0.05),
});

/**
 * The finger lets go; it enjoys it a moment longer.
 * @param state - The stroking before
 * @returns Without the finger
 */
export const stopPetting = (state: PetState): PetState => ({ ...state, isHeld: false });

/**
 * Whether anything still moves; if not, nothing needs to be drawn again.
 * @param state - The stroking
 * @returns True until it stands still again and the last heart is gone
 */
export const isPetting = (state: PetState): boolean => state.isHeld || state.left > 0 || state.joy > 0 || state.hearts.length > 0;

/**
 * The stroking after some time has passed.
 * @param state - The stroking before
 * @param elapsedMs - The time since the last moment
 * @returns The stroking after
 */
export const stepPet = (state: PetState, elapsedMs: number): PetState => {
    if (!isPetting(state)) return state;
    const seconds = elapsedMs / 1000;
    const left = state.isHeld ? AFTERGLOW_SECONDS : Math.max(0, state.left - seconds);
    const enjoys = left > 0;
    let joy = state.joy + ((enjoys ? 1 : 0) - state.joy) * Math.min(1, (enjoys ? JOY_IN : JOY_OUT) * seconds);
    if (!enjoys && joy < 0.02) joy = 0;
    let hearts = state.hearts.map((heart) => ({ ...heart, age: heart.age + seconds })).filter((heart) => heart.age < HEART_SECONDS);
    let { nextHeart, heartCount } = state;
    nextHeart = Math.max(0, nextHeart - seconds);
    // The last heart starts while it still enjoys it, not when it is already looking round again.
    if (nextHeart === 0 && left > AFTERGLOW_SECONDS / 3) {
        const place = HEART_PLACES[heartCount % HEART_PLACES.length] ?? HEART_PLACES[0];
        hearts = [...hearts, { id: heartCount, age: 0, ...place }];
        heartCount += 1;
        nextHeart = HEART_EVERY_SECONDS;
    }
    return { clock: joy === 0 ? 0 : state.clock + seconds, joy, left, isHeld: state.isHeld, hearts, nextHeart, heartCount };
};

/**
 * What to draw in a moment of the stroking.
 * @param state - The stroking
 * @returns The transforms of the figure, its leaf and the hearts
 */
export const petPose = (state: PetState): PetPose => {
    const { clock, joy } = state;
    // It presses itself against the finger and lets go again, like a purr one can see.
    const press = joy * (0.7 + 0.3 * Math.sin(2 * Math.PI * 1.9 * clock));
    const sideways = joy * 0.055 * Math.sin(2 * Math.PI * 1.15 * clock);
    const bodyTransform = `matrix(${(1 + 0.045 * press).toFixed(4)} 0 ${(-sideways).toFixed(4)} ${(1 - 0.085 * press).toFixed(4)} 0 0)`;
    const hearts = state.hearts.map((heart) => {
        const way = heart.age / HEART_SECONDS;
        // It pops out, drifts up slower and slower, and fades at the end.
        const pop = Math.min(1, way / 0.18);
        const scale = heart.size * pop * (1.25 - 0.25 * pop);
        const x = heart.x + 4 * Math.sin(2 * Math.PI * (way * 0.9 + heart.id * 0.37));
        const y = HEART_START_Y - HEART_RISE * (1 - (1 - way) ** 2);
        return { id: heart.id, transform: `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(3)})`, opacity: Math.min(1, (1 - way) / 0.3) };
    });
    return { bodyTransform, leafAngle: joy * 11 * Math.sin(2 * Math.PI * 2.6 * clock), hearts };
};
