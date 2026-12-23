import type { LibraryExerciseId } from './exerciseLibrary';

/** Exercise, sets, reps and, when there are any, drop sets. */
type TemplateExercise = readonly [exerciseId: LibraryExerciseId, sets: number, reps: number, drops?: number];

/** What a template's day trains; also the key of its translated name. */
export type TemplateDayName =
    | 'shouldersArms' | 'shouldersArmsAbs' | 'chestBack' | 'upperBody' | 'legs' | 'pushQuads' | 'pullHamstrings';

/** A split to start from, copied when it is chosen. */
export interface SplitTemplate {
    /** Also the key of its translated name. */
    id: 'hybrid4' | 'hybrid5' | 'arnold5' | 'pushPull4';
    days: readonly { name: TemplateDayName; exercises: readonly TemplateExercise[] }[];
}

/** The splits the app brings along. */
export const SPLIT_TEMPLATES: readonly SplitTemplate[] = [
    {
        id: 'hybrid4',
        days: [
            { name: 'shouldersArms', exercises: [
                ['warmupHandstand', 0, 0], ['lateralRaisesMachine', 3, 8], ['cableLateralRaises', 3, 8], ['dumbbellLateralRaises', 1, 8, 4],
                ['reverseButterfly', 3, 8], ['cablePushdowns', 3, 8], ['cableExtension', 3, 8], ['bicepCableCurl', 3, 8], ['bicepHammerCurl', 3, 8],
                ['cardio', 0, 0],
            ] },
            { name: 'upperBody', exercises: [
                ['warmupHandstand', 0, 0], ['pullUpWide', 3, 8], ['cableRowsWide', 3, 8], ['inclineFlyMachine', 3, 8], ['butterfly', 3, 8, 1],
                ['dumbbellLateralRaises', 3, 8], ['frontRaises', 3, 8], ['reverseCableButterfly', 3, 8], ['hangingLegRaises', 3, 12],
                ['cardio', 0, 0],
            ] },
            { name: 'chestBack', exercises: [
                ['warmupHandstand', 0, 0], ['benchpressMachine', 3, 6], ['butterfly', 3, 8, 1], ['dipsMachine', 1, 40], ['cableRowsClose', 3, 8],
                ['tBarRows', 3, 8], ['pullUpWide', 1, 20], ['abWheelMachine', 3, 6], ['hangingLegRaises', 3, 12], ['cardio', 0, 0],
            ] },
            { name: 'legs', exercises: [
                ['warmupHandstand', 0, 0], ['calfRaisesSit', 3, 8], ['legpress', 3, 8], ['foltermaschine', 3, 10], ['legExtensionMachine', 4, 8],
                ['legCurlMachine', 4, 8], ['adductors', 3, 8], ['cardio', 0, 0],
            ] },
        ],
    },
    {
        id: 'pushPull4',
        days: [
            { name: 'pushQuads', exercises: [
                ['dbInclineBenchpress', 2, 8], ['butterfly', 3, 8], ['pushups', 2, 8], ['frenchPressIncline', 3, 8], ['dipsMachine', 1, 50],
                ['dumbbellLateralRaises', 2, 8, 2], ['legExtensionMachine', 3, 8], ['squat', 2, 8],
            ] },
            { name: 'pullHamstrings', exercises: [
                ['cablePullovers', 3, 8], ['cableRowsClose', 2, 8], ['cableRowsWide', 3, 8], ['bicepCurlMachine', 2, 8], ['bicepHammerCurl', 2, 8],
                ['reverseButterflyMachine', 2, 8], ['legCurlMachine', 3, 8], ['romanianDeadlift', 2, 12],
            ] },
            { name: 'chestBack', exercises: [
                ['inclineFlyMachine', 3, 8], ['butterfly', 3, 8], ['pushups', 3, 12], ['cablePullovers', 3, 8], ['cableRowsClose', 3, 8], ['tBarRows', 3, 8],
            ] },
            { name: 'shouldersArmsAbs', exercises: [
                ['lateralRaisesMachine', 3, 8], ['cableLateralRaises', 3, 8], ['dumbbellLateralRaises', 1, 8, 4], ['reverseButterflyMachine', 3, 8],
                ['overheadpressMachine', 2, 8], ['ruehlCurl', 3, 8], ['frenchPressIncline', 3, 8], ['abWheelMachine', 3, 24], ['hangingLegRaises', 3, 20],
            ] },
        ],
    },
    {
        id: 'hybrid5',
        days: [
            { name: 'legs', exercises: [
                ['warmupHandstand', 0, 0], ['calfRaisesSit', 3, 8], ['squat', 3, 5], ['legpress', 3, 8], ['foltermaschine', 3, 10],
                ['legExtensionMachine', 5, 8], ['legCurlMachine', 5, 8], ['adductors', 3, 8],
            ] },
            { name: 'chestBack', exercises: [
                ['warmupHandstand', 0, 0], ['bbBenchpress1ct', 1, 3], ['bbBenchpress1ct', 2, 6], ['butterfly', 3, 8, 1], ['dipsMachine', 1, 50],
                ['cablePullovers', 3, 8], ['cableRowsClose', 3, 8], ['tBarRows', 3, 8], ['abWheelMachine', 3, 6], ['cardio', 0, 0],
            ] },
            { name: 'shouldersArms', exercises: [
                ['warmupHandstand', 0, 0], ['lateralRaisesMachine', 3, 8], ['cableLateralRaises', 3, 8], ['dumbbellLateralRaises', 1, 8, 4],
                ['reverseButterfly', 3, 8], ['reverseCableButterfly', 3, 8], ['cablePushdowns', 3, 8], ['cableExtension', 3, 8],
                ['bicepCableCurl', 3, 8], ['bicepHammerCurl', 3, 8], ['cardio', 0, 0],
            ] },
            { name: 'upperBody', exercises: [
                ['warmupHandstand', 0, 0], ['deadlift', 1, 3], ['deadlift', 2, 6], ['cablePullovers', 3, 8], ['tBarRows', 3, 8],
                ['inclineFlyMachine', 3, 8], ['butterfly', 3, 8, 1], ['pushups', 3, 12], ['hangingLegRaises', 3, 12], ['cardio', 0, 0],
            ] },
            { name: 'shouldersArms', exercises: [
                ['warmupHandstand', 0, 0], ['cableLateralRaises', 3, 8], ['dumbbellLateralRaises', 1, 8, 4], ['reverseButterfly', 3, 8],
                ['frontRaises', 3, 8], ['bicepCableCurl', 3, 8], ['bicepHammerCurl', 3, 8], ['cablePushdowns', 3, 8], ['cableExtension', 3, 8],
                ['cardio', 0, 0],
            ] },
        ],
    },
    {
        id: 'arnold5',
        days: [
            { name: 'chestBack', exercises: [
                ['inclineFlyMachine', 3, 8, 2], ['benchpressMachine', 3, 8, 2], ['chestPressMachine', 3, 8, 2], ['cablePullovers', 3, 8, 2],
                ['cablePulldownsClose', 3, 8, 2], ['tBarRows', 3, 8, 2], ['cableRowsWide', 3, 8, 2],
            ] },
            { name: 'shouldersArms', exercises: [
                ['lateralRaises', 3, 8, 2], ['lateralRaisesMachine', 3, 8, 2], ['dumbbellLateralRaises', 1, 8, 4], ['reverseButterflyMachine', 3, 8, 2],
                ['overheadpressMachine', 2, 8, 2], ['bicepCurlMachine', 3, 8, 2], ['bicepHammerCurl', 2, 8], ['frenchPressIncline', 3, 8],
                ['cableExtension1Arm', 2, 8, 2],
            ] },
            { name: 'legs', exercises: [
                ['calfRaisesSit', 3, 8, 3], ['sissySquatMultipress', 3, 8, 2], ['legExtensionMachine', 3, 8, 2], ['legCurlMachine', 3, 8, 2],
                ['foltermaschine', 2, 8, 2], ['romanianDeadlift', 2, 12, 2], ['hyperextension', 3, 20], ['adductors', 3, 8],
            ] },
            { name: 'chestBack', exercises: [
                ['inclineFlyMachine', 3, 8, 1], ['benchpressMachine', 3, 8, 1], ['butterfly', 3, 8, 2], ['dipsMachine', 1, 50],
                ['cablePullovers', 3, 8, 2], ['cableRowsClose', 3, 8, 2], ['tBarRows', 3, 8, 2], ['cableRowsWide', 3, 8, 2],
            ] },
            { name: 'shouldersArmsAbs', exercises: [
                ['lateralRaisesMachine', 3, 8, 2], ['dumbbellLateralRaises', 3, 8, 2], ['reverseButterflyMachine', 2, 8, 2], ['overheadpressMachine', 2, 8, 2],
                ['ruehlCurl', 3, 8, 2], ['frenchPressIncline', 3, 8, 2], ['abWheelMachine', 3, 24], ['hangingLegRaises', 3, 20],
            ] },
        ],
    },
];
