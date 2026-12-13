import type { NativeStackScreenProps } from '@react-navigation/native-stack';

/**
 * Every route of the root stack and the params it takes. None takes any yet;
 * a route that needs params changes its `undefined` to an object type here,
 * and every `navigate()` call is then checked against it.
 */
export type RootStackParamList = {
    Welcome: undefined;
    ProfileSetup: undefined;
    Dashboard: undefined;
    Diet: undefined;
    Cart: undefined;
    Dishes: undefined;
    Ingredients: undefined;
    Settings: undefined;
};

/** The name of a route in the root stack. */
export type RouteName = keyof RootStackParamList;

/** The props React Navigation passes to the screen registered for `Route`. */
export type RootScreenProps<Route extends RouteName> = NativeStackScreenProps<RootStackParamList, Route>;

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
