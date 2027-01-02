import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { MaterialTopTabScreenProps } from '@react-navigation/material-top-tabs';
import type { HomeCardKey } from '@core/utils/homeCards';
import type { SettingsPage } from '@features/settings/settingsPages';

/**
 * The screens of the bottom bar. They live side by side in one pager
 * (`TabsNavigator`), so a swipe shows the neighbouring screen moving in.
 */
export type TabParamList = {
    Dashboard: undefined;
    /** The training plan and the exercises (ADR 0049). */
    /** With a day: that day of the plan opens (#481). */
    Training: { dayId?: string } | undefined;
    Diet: undefined;
    Dishes: undefined;
    /** The ingredients, with the way to the shopping list (ADR 0068). */
    Pantry: undefined;
};

/**
 * Every route of the root stack and the params it takes. `Tabs` holds the
 * pager with the tab screens; navigating to one of those from a stack
 * screen goes through it: `navigate('Tabs', { screen: 'Diet' })`.
 */
export type RootStackParamList = {
    Welcome: undefined;
    ProfileSetup: undefined;
    /** Which cards Start shows, and the bedtime (#566); after the first profile it leads on to Start, later back. */
    CardSetup: { isFirstSetup?: boolean } | undefined;
    Tabs: NavigatorScreenParams<TabParamList> | undefined;
    /** Without a page: the settings menu; with one: that page of it. */
    /** `card` opens the settings of one of Start's cards on the page `home`. */
    Settings: { page?: SettingsPage; card?: HomeCardKey } | undefined;
    /** Every weigh-in, to correct or delete (#259); opened from the weight card on Start. */
    WeightLog: undefined;
    /** How each day of a month went by the training plan (#510); opened from the week on Training. */
    TrainingCalendar: undefined;
    /** All exercises, to look up, change and add (#512); opened from Training. */
    Exercises: undefined;
    /** The sets each muscle gets in a week of the plan (#513); opened from the figure on Training. */
    WeeklySets: undefined;
    /** The shopping list of the coming days (#514); opened from the pantry. */
    Shopping: undefined;
    /** The tree, or the choice of its seed (ADR 0080); opened from its card on Start. */
    Tree: undefined;
    /** The points the days earned for the tree, month by month (#563); opened from its card and its page. */
    Points: undefined;
    /** What was said with the chameleon, to read up on and to go on writing (ADR 0095); opened by holding the chameleon on the bar. */
    Conversation: undefined;
    /** The workout under way (ADR 0054); started from a training day. */
    Workout: undefined;
};

/** The name of one of the tab screens. */
export type TabRouteName = keyof TabParamList;

/** The name of any screen: a route of the root stack or a tab screen. */
export type RouteName = Exclude<keyof RootStackParamList, 'Tabs'> | TabRouteName;

/** The props React Navigation passes to a tab screen: its own, and the stack's around it. */
export type TabScreenProps<Route extends TabRouteName> = CompositeScreenProps<
    MaterialTopTabScreenProps<TabParamList, Route>,
    NativeStackScreenProps<RootStackParamList>
>;

/** The props React Navigation passes to the screen registered for `Route`. */
export type RootScreenProps<Route extends RouteName> = Route extends TabRouteName
    ? TabScreenProps<Route>
    : NativeStackScreenProps<RootStackParamList, Exclude<Route, TabRouteName>>;

// Makes useNavigation() and the navigation prop typed across the app without
// passing the param list to each call. This is React Navigation's documented
// pattern, and it requires an interface that only extends.
declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace -- global augmentation demanded by React Navigation
    namespace ReactNavigation {
        // eslint-disable-next-line @typescript-eslint/no-empty-interface, @typescript-eslint/no-empty-object-type -- declaration merging needs an interface
        interface RootParamList extends RootStackParamList {}
    }
}
