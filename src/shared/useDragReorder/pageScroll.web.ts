/**
 * Stops the page from scrolling while a row is dragged (web). The browser
 * starts scrolling on the first move of a finger unless that move is
 * cancelled, and switching a list's scrolling off after the touch began is too
 * late for it. So while a row is held, every finger move is cancelled: the
 * drag still sees it, the page stays put.
 */

// Cancels the browser's own handling of a finger move: scrolling.
const preventScroll = (event: Event): void => {
    if (event.cancelable) event.preventDefault();
};

let blocked = false;

/**
 * Blocks or allows scrolling by finger, for the whole page.
 * @param shouldBlock - Whether scrolling is blocked from now on
 */
export const setPageScrollBlocked = (shouldBlock: boolean): void => {
    if (shouldBlock === blocked) return;
    blocked = shouldBlock;
    // Not passive: a passive listener may not cancel the move.
    if (shouldBlock) document.addEventListener('touchmove', preventScroll, { passive: false });
    else document.removeEventListener('touchmove', preventScroll);
};
