/**
 * The pages Settings is split into. The settings menu lists them; each opens as
 * the Settings route again with its page as a param, so Back returns to the menu.
 * `cloud` and `claude` exist only in the web app, the one that syncs with the
 * account Claude works on.
 */
export type SettingsPage = 'general' | 'appearance' | 'home' | 'goals' | 'cloud' | 'claude' | 'ai' | 'data' | 'reset';
