// Jest setup file for Khaya

// 20 s per test instead of Jest's 5 s. React Native loads many of its modules
// lazily, on first use, so the first test of a heavy screen or modal suite is
// the one that transforms them. With a warm cache that takes milliseconds; with
// a cold one (after a change to package.json, or `--no-cache`) it took 5 to 15 s
// and those first tests timed out (#53). A hanging test still fails, just later.
jest.setTimeout(20000);

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock expo-sqlite
jest.mock('expo-sqlite', () => ({
    openDatabaseSync: jest.fn(() => ({
        execAsync: jest.fn(),
        runAsync: jest.fn(),
        getFirstAsync: jest.fn(),
        getAllAsync: jest.fn(() => []),
    })),
}));

// Mock expo-localization
jest.mock('expo-localization', () => ({
    getLocales: jest.fn(() => [{ languageCode: 'en' }]),
}));

// Mock react-i18next
// Returns the key instead of the text. A key of a component namespace comes back
// as `<namespace>:<key>`, the way i18next spells it, so tests see which file it is from.
jest.mock('react-i18next', () => ({
    useTranslation: (namespace) => ({
        t: (rawKey, params) => {
            const key = typeof namespace === 'string' && !rawKey.includes(':')
                ? `${namespace}:${rawKey}`
                : rawKey;
            if (params) {
                let result = key;
                Object.entries(params).forEach(([k, v]) => {
                    result = result.replace(`{{${k}}}`, v);
                });
                return result;
            }
            return key;
        },
        i18n: {
            language: 'en',
            changeLanguage: jest.fn(),
        },
    }),
    initReactI18next: {
        type: '3rdParty',
        init: jest.fn(),
    },
}));

// Mock expo-haptics: no vibration motor in tests; the calls are checked instead.
jest.mock('expo-haptics', () => ({
    selectionAsync: jest.fn(() => Promise.resolve()),
}));

// Mock react-native-svg
jest.mock('react-native-svg', () => {
    const React = require('react');
    const { View } = require('react-native');
    const createMockComponent = (name) => {
        const MockComponent = (props) => React.createElement(View, { ...props, testID: name });
        MockComponent.displayName = name;
        return MockComponent;
    };
    return {
        __esModule: true,
        default: createMockComponent('Svg'),
        Svg: createMockComponent('Svg'),
        Circle: createMockComponent('Circle'),
        Path: createMockComponent('Path'),
        G: createMockComponent('G'),
        Line: createMockComponent('Line'),
        Rect: createMockComponent('Rect'),
        Text: createMockComponent('SvgText'),
        TSpan: createMockComponent('TSpan'),
        Defs: createMockComponent('Defs'),
        LinearGradient: createMockComponent('LinearGradient'),
        RadialGradient: createMockComponent('RadialGradient'),
        Ellipse: createMockComponent('Ellipse'),
        ClipPath: createMockComponent('ClipPath'),
        Pattern: createMockComponent('Pattern'),
        Stop: createMockComponent('Stop'),
        SvgXml: createMockComponent('SvgXml'),
    };
});

// Mock react-native-gesture-handler
jest.mock('react-native-gesture-handler', () => {
    const View = require('react-native').View;
    // Gesture.Pan() returns a builder whose every setter returns the builder;
    // the last onEnd callback is kept so tests can play a finished swipe.
    const createPan = () => {
        const pan = { handlers: {} };
        for (const setter of ['runOnJS', 'enabled', 'activeOffsetX', 'failOffsetY', 'onStart', 'onUpdate']) {
            pan[setter] = () => pan;
        }
        pan.onEnd = (handler) => {
            pan.handlers.onEnd = handler;
            return pan;
        };
        return pan;
    };
    // The gesture of the most recently rendered detector, for tests to play.
    let lastGesture = null;
    const GestureDetector = ({ gesture, children }) => {
        lastGesture = gesture;
        return children;
    };
    return {
        GestureHandlerRootView: View,
        PanGestureHandler: View,
        GestureDetector,
        Gesture: { Pan: createPan },
        __lastGesture: () => lastGesture,
        State: {},
        Directions: {},
    };
});

// Mock @react-navigation/native
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useFocusEffect: (cb) => {
        const React = require('react');
        React.useEffect(() => {
            const cleanup = cb();
            return typeof cleanup === 'function' ? cleanup : undefined;
        }, []);
    },
    useIsFocused: () => true,
    useNavigation: () => ({
        navigate: jest.fn(),
        goBack: jest.fn(),
        setOptions: jest.fn(),
    }),
}));

// Mock storage module
jest.mock('./src/core/storage/storage', () => ({
    loadUserProfile: jest.fn(() => Promise.resolve(null)),
    saveUserProfile: jest.fn(() => Promise.resolve(true)),
    getLatestWeight: jest.fn(() => Promise.resolve(null)),
    loadWeightHistory: jest.fn(() => Promise.resolve({})),
    saveWeightEntry: jest.fn(() => Promise.resolve(true)),
    deleteWeightEntry: jest.fn(() => Promise.resolve(true)),
    loadWeightDeletions: jest.fn(() => Promise.resolve({})),
    saveTabOrder: jest.fn(() => Promise.resolve()),
    loadTabOrder: jest.fn(() => Promise.resolve(null)),
    saveDynamicSlots: jest.fn(() => Promise.resolve(true)),
    loadDynamicSlots: jest.fn(() => Promise.resolve([])),
    loadAllDishes: jest.fn(() => Promise.resolve([])),
    saveTrainingSplit: jest.fn(() => Promise.resolve(true)),
    loadTrainingSplits: jest.fn(() => Promise.resolve([])),
    deleteTrainingSplit: jest.fn(() => Promise.resolve(true)),
    loadActiveSplitId: jest.fn(() => Promise.resolve(null)),
    saveActiveSplitId: jest.fn(() => Promise.resolve(true)),
    saveWorkout: jest.fn(() => Promise.resolve(true)),
    loadRhythmDays: jest.fn(() => Promise.resolve(null)),
    loadWorkouts: jest.fn(() => Promise.resolve([])),
    deleteWorkout: jest.fn(() => Promise.resolve(true)),
    loadTreeRecords: jest.fn(() => Promise.resolve({ plantings: {}, waterings: {}, points: {} })),
    plantSeed: jest.fn(() => Promise.resolve(true)),
    waterTree: jest.fn(() => Promise.resolve(true)),
    savePointsOfDay: jest.fn(() => Promise.resolve(true)),
    loadMuscleFocuses: jest.fn(() => Promise.resolve({})),
    recordPlanVersion: jest.fn(() => Promise.resolve([])),
    saveMuscleFocuses: jest.fn(() => Promise.resolve(true)),
    saveExercise: jest.fn(() => Promise.resolve(true)),
    loadStoredExercises: jest.fn(() => Promise.resolve([])),
    deleteExercise: jest.fn(() => Promise.resolve(true)),
    loadAllIngredients: jest.fn(() => Promise.resolve([])),
    saveDish: jest.fn(() => Promise.resolve({ success: true, id: 1 })),
    updateDish: jest.fn(() => Promise.resolve(true)),
    answerNewDishPicture: jest.fn(() => Promise.resolve(true)),
    deleteDish: jest.fn(() => Promise.resolve(true)),
    getDishById: jest.fn(() => Promise.resolve(null)),
    getRawMealPlansForRange: jest.fn(() => Promise.resolve([])),
    bulkUpdateIngredientStock: jest.fn(() => Promise.resolve(true)),
    loadSectionNames: jest.fn(() => Promise.resolve({})),
    saveSectionNames: jest.fn(() => Promise.resolve(true)),
    loadClaudeNotes: jest.fn(() => Promise.resolve('')),
    loadAccentHue: jest.fn(() => Promise.resolve(null)),
    loadHomeCards: jest.fn(() => Promise.resolve({ order: ['phase', 'today', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity'], hidden: ['water', 'sauna', 'stress', 'caffeine', 'activity'], active: [] })),
    saveHomeCards: jest.fn(() => Promise.resolve(true)),
    onTreeChange: jest.fn(() => () => undefined),
    onDayChange: jest.fn(() => () => undefined),
    loadIllDays: jest.fn(() => Promise.resolve(new Set())),
    saveIllDay: jest.fn(() => Promise.resolve(true)),
    loadAllDailyData: jest.fn(() => Promise.resolve({})),
    loadDayParts: jest.fn(() => Promise.resolve({})),
    saveDayParts: jest.fn(() => Promise.resolve(true)),
    loadMissedPoints: jest.fn(() => Promise.resolve(null)),
    saveMissedPoints: jest.fn(() => Promise.resolve(true)),
    loadBedtime: jest.fn(() => Promise.resolve(null)),
    saveBedtime: jest.fn(() => Promise.resolve(true)),
    loadCardSetupSeen: jest.fn(() => Promise.resolve(true)),
    saveCardSetupSeen: jest.fn(() => Promise.resolve(true)),
    loadHeartDays: jest.fn(() => Promise.resolve({})),
    saveRestingPulse: jest.fn(() => Promise.resolve(true)),
    saveHealthHeart: jest.fn(() => Promise.resolve(0)),
    loadAlcoholDays: jest.fn(() => Promise.resolve({})),
    addAlcoholDrink: jest.fn(() => Promise.resolve(true)),
    removeAlcoholDrink: jest.fn(() => Promise.resolve(true)),
    saveNoAlcohol: jest.fn(() => Promise.resolve(true)),
    loadTick: jest.fn(() => Promise.resolve(null)),
    saveTick: jest.fn(() => Promise.resolve(true)),
    loadSunscreenMonths: jest.fn(() => Promise.resolve([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])),
    saveSunscreenMonths: jest.fn(() => Promise.resolve(true)),
    loadIsMissed: jest.fn(() => Promise.resolve(false)),
    saveIsMissed: jest.fn(() => Promise.resolve(true)),
    loadWaterGoal: jest.fn(() => Promise.resolve(null)),
    DEFAULT_SETTING_INFO: { hints: true, studies: false },
    loadSettingInfo: jest.fn(() => Promise.resolve({ hints: true, studies: false })),
    AI_PROVIDERS: ['near', 'other'],
    NO_AI_SETTINGS: jest.requireActual('./src/core/storage/api/aiSettings').NO_AI_SETTINGS,
    loadAiSettings: jest.fn(() => Promise.resolve(jest.requireActual('./src/core/storage/api/aiSettings').NO_AI_SETTINGS)),
    onAiSettingsChange: jest.fn(() => () => undefined),
    saveAiSettings: jest.fn(() => Promise.resolve(true)),
    NO_AI_SPENDING: jest.requireActual('./src/core/storage/api/aiSpending').NO_AI_SPENDING,
    loadAiSpending: jest.fn(() => Promise.resolve(jest.requireActual('./src/core/storage/api/aiSpending').NO_AI_SPENDING)),
    onAiSpendingChange: jest.fn(() => () => undefined),
    updateAiSpending: jest.fn(change => Promise.resolve(change(jest.requireActual('./src/core/storage/api/aiSpending').NO_AI_SPENDING))),
    loadAiConversation: jest.fn(() => Promise.resolve([])),
    onAiConversationChange: jest.fn(() => () => undefined),
    updateAiConversation: jest.fn(change => Promise.resolve(change([]))),
    clearAiConversation: jest.fn(() => Promise.resolve(true)),
    saveSettingInfo: jest.fn(() => Promise.resolve(true)),
    loadUsualSauna: jest.fn(() => Promise.resolve({ minutes: 20, temperature: 90 })),
    saveUsualSauna: jest.fn(() => Promise.resolve(true)),
    loadSaunaSession: jest.fn(() => Promise.resolve(null)),
    saveSaunaSession: jest.fn(() => Promise.resolve(true)),
    loadDayActivities: jest.fn(() => Promise.resolve({})),
    loadWaterActivityOn: jest.fn(() => Promise.resolve(true)),
    saveWaterActivityOn: jest.fn(() => Promise.resolve(true)),
    loadWaterPerHour: jest.fn(() => Promise.resolve(2)),
    saveWaterPerHour: jest.fn(() => Promise.resolve(true)),
    saveDayActivity: jest.fn(() => Promise.resolve(true)),
    loadSaunaDay: jest.fn(() => Promise.resolve(null)),
    loadSaunaWeekdays: jest.fn(() => Promise.resolve([])),
    saveSaunaWeekdays: jest.fn(() => Promise.resolve(true)),
    saveSaunaDay: jest.fn(() => Promise.resolve(true)),
    loadBodyWeight: jest.fn(() => Promise.resolve(null)),
    saveWaterGoal: jest.fn(() => Promise.resolve(true)),
    loadWaterGlasses: jest.fn(() => Promise.resolve(0)),
    saveWaterGlasses: jest.fn(() => Promise.resolve(true)),
    loadStepsDays: jest.fn(() => Promise.resolve({})),
    saveStepsDay: jest.fn(() => Promise.resolve(true)),
    saveHealthSteps: jest.fn(() => Promise.resolve(0)),
    loadSleepDays: jest.fn(() => Promise.resolve({})),
    saveTypedSleep: jest.fn(() => Promise.resolve(true)),
    saveHealthSleep: jest.fn(() => Promise.resolve(0)),
    loadStepsGoal: jest.fn(() => Promise.resolve(8000)),
    saveStepsGoal: jest.fn(() => Promise.resolve(true)),
    loadStressLevels: jest.fn(() => Promise.resolve({})),
    saveStressLevel: jest.fn(() => Promise.resolve(true)),
    loadCaffeineIntakes: jest.fn(() => Promise.resolve([])),
    addCaffeineIntake: jest.fn(() => Promise.resolve(true)),
    removeCaffeineIntake: jest.fn(() => Promise.resolve(true)),
    loadCaffeineSettings: jest.fn(() => Promise.resolve({ halfLifeHours: 5, thresholdMg: 35 })),
    saveCaffeineSettings: jest.fn(() => Promise.resolve(true)),
    saveAccentHue: jest.fn(() => Promise.resolve(true)),
    saveClaudeNotes: jest.fn(() => Promise.resolve(true)),
    deleteSection: jest.fn(() => Promise.resolve({})),
    moveSection: jest.fn(() => Promise.resolve({})),
    saveIngredient: jest.fn(() => Promise.resolve({ success: true, id: 1 })),
    updateIngredient: jest.fn(() => Promise.resolve(true)),
    deleteIngredient: jest.fn(() => Promise.resolve(true)),
    saveMealPlanItem: jest.fn(() => Promise.resolve(true)),
    getMealPlanForDate: jest.fn(() => Promise.resolve({})),
    getMealPlanForWeek: jest.fn(() => Promise.resolve({})),
    deleteMealPlanItem: jest.fn(() => Promise.resolve(true)),
    saveWeekPreset: jest.fn(() => Promise.resolve({ success: true, id: 'test' })),
    loadAllWeekPresets: jest.fn(() => Promise.resolve([])),
    deleteWeekPreset: jest.fn(() => Promise.resolve(true)),
    getWeekMealData: jest.fn(() => Promise.resolve({})),
    getDayNutrition: jest.fn(() => Promise.resolve({
        date: '2026-01-01',
        entries: [],
        planned: { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 },
        consumed: { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 },
    })),
    setMealsConsumed: jest.fn(() => Promise.resolve(true)),
    updateMealServings: jest.fn(() => Promise.resolve(true)),
    setMealTuning: jest.fn(() => Promise.resolve(true)),
    setMealFreshlyCooked: jest.fn(() => Promise.resolve(true)),
    keepDayTargets: jest.fn(() => Promise.resolve(true)),
    loadDayTargets: jest.fn(() => Promise.resolve({})),
    keepEatenMeals: jest.fn(() => Promise.resolve(true)),
    saveOneOffMeal: jest.fn(() => Promise.resolve(true)),
    clearAllData: jest.fn(() => Promise.resolve(true)),
    resetData: jest.fn(() => Promise.resolve(true)),
    exportAllData: jest.fn(() => Promise.resolve({ platform: 'web', entries: {} })),
    applyDataEntries: jest.fn(() => Promise.resolve(true)),
    importAllData: jest.fn(() => Promise.resolve(true)),
}));

// Mock seedDatabase
jest.mock('./src/core/utils/seedDatabase', () => ({
    seedDatabase: jest.fn(() => Promise.resolve({ success: true, ingredientsAdded: 0, dishesAdded: 0 })),
}));

// Suppress noisy console warnings in tests
const originalWarn = console.warn;
console.warn = (...args) => {
    if (typeof args[0] === 'string' && args[0].includes('deprecated')) return;
    originalWarn(...args);
};
