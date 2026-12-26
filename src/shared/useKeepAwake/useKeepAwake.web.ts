import { useEffect } from 'react';

/**
 * Keeps the screen on while something runs that is only looked at, such as a timer. A browser that cannot, or refuses,
 * as on a low battery, leaves it as it is.
 * @param isOn - Whether the screen should stay on
 */
export const useKeepAwake = (isOn: boolean): void => {
    useEffect(() => {
        if (!isOn || !('wakeLock' in navigator)) return;
        let lock: WakeLockSentinel | null = null;
        let isWanted = true;
        const request = async (): Promise<void> => {
            try {
                const granted = await navigator.wakeLock.request('screen');
                if (isWanted) lock = granted;
                else await granted.release();
            } catch {
                // The screen may turn off: the timer goes by the clock and is right again afterwards.
            }
        };
        // The browser takes the lock away when the page is left, so it is asked again on coming back.
        const onVisible = (): void => {
            if (document.visibilityState === 'visible') void request();
        };
        void request();
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            isWanted = false;
            document.removeEventListener('visibilitychange', onVisible);
            lock?.release().catch(() => undefined);
        };
    }, [isOn]);
};
