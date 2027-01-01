import { Platform } from 'react-native';

const CHAMELEON_HEIGHT = 64;

/** Free space at the end of a page with the chameleon on its bar, so that the last card can be moved clear of it. The native app has none. */
export const ASSISTANT_ROOM = Platform.OS === 'web' ? CHAMELEON_HEIGHT : 0;
