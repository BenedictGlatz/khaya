import appConfig from '../../../app.json';

/** The app's version, read from `app.json` so the About section cannot drift from the build. */
export const APP_VERSION: string = appConfig.expo.version;

// Characters of the commit hash shown, as git shows it in short form.
const SHORT_COMMIT_LENGTH = 7;

/**
 * The version as the About section shows it: the app version, plus the short
 * commit of the web build when the deploy workflow set one
 * (`EXPO_PUBLIC_BUILD_ID`), e.g. `1.0.0 (3329df6)`. The commit tells whether a
 * home-screen app has picked up the newest deploy.
 * @param buildId - The full commit hash of the build, if any
 * @returns The text to show
 */
export const versionLabel = (buildId: string | undefined): string =>
    buildId ? `${APP_VERSION} (${buildId.slice(0, SHORT_COMMIT_LENGTH)})` : APP_VERSION;
