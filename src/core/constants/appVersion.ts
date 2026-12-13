import appConfig from '../../../app.json';

/** The app's version, read from `app.json` so the About section cannot drift from the build. */
export const APP_VERSION: string = appConfig.expo.version;
