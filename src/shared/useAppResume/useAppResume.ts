import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/**
 * Calls `onResume` each time the app comes back to the foreground: switching
 * back to it, or unlocking the phone with it open. In the web app this is the
 * page becoming visible again (`visibilitychange`), which is what a minimized
 * home-screen app does when reopened; screen focus does not change then.
 * @param onResume - What to do; the latest function given is used
 */
export const useAppResume = (onResume: () => void): void => {
    // The listener is added once; it calls whatever function was given last.
    const latestOnResume = useRef(onResume);
    latestOnResume.current = onResume;

    useEffect(() => {
        const subscription = AppState.addEventListener('change', state => {
            if (state === 'active') latestOnResume.current();
        });
        // react-native-web returns nothing where the page cannot tell its visibility.
        return () => subscription?.remove();
    }, []);
};
