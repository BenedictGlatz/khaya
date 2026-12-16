/**
 * The pages Settings is split into. The settings menu lists them; each opens as
 * the Settings route again with its page as a param, so Back returns to the menu.
 * `cloud` exists only in the web app.
 */
export type SettingsPage = 'general' | 'goals' | 'cloud' | 'data' | 'reset';
