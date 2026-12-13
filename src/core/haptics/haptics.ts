/**
 * Haptic feedback on iOS and Android. The web version is haptics.web.ts.
 */
import * as Haptics from 'expo-haptics';
import { createLogger } from '@core/logger';

const logger = createLogger('haptics');

/**
 * A short tap felt in the hand, for a small confirmed action such as ticking
 * off a meal. Does nothing where the device has no vibration motor.
 */
export const tapFeedback = (): void => {
    // Fire and forget: a missing tap must never hold up or break the action itself.
    Haptics.selectionAsync().catch((error: unknown) => logger.warn('Haptic feedback failed:', error));
};
