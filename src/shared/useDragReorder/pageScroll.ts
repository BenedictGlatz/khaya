/**
 * Stops the page from scrolling while a row is dragged. iOS and Android: the
 * list's own scrolling is switched off and the drag's responder holds the
 * gesture, so there is nothing more to do here. The web has its own file.
 * @param _blocked - Whether scrolling is blocked from now on
 */
export const setPageScrollBlocked = (_blocked: boolean): void => {
    // Nothing to do on iOS and Android.
};
