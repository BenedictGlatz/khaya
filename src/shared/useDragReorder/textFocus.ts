/**
 * Ends typing and text selection before a row is dragged. iOS and Android:
 * a held row takes the gesture from text fields anyway, so nothing is needed.
 * The web has its own file.
 */

/**
 * Ends any text selection, and leaves a text field that has the focus.
 */
export const releaseTextFocus = (): void => {
    // Nothing to do on iOS and Android.
};

/**
 * Ends a text selection somewhere on the page, but leaves typing alone.
 */
export const clearTextSelection = (): void => {
    // Nothing to do on iOS and Android.
};
