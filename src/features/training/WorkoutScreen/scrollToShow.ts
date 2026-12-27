/** Something on a page that scrolls: where it is and how high. */
interface Span {
    y: number;
    height: number;
}

/**
 * How far a page has to scroll so that a card on it can be seen whole.
 * @param card - The card, in the page's content
 * @param seen - The part of the content that is seen now
 * @param margins - The room to keep free above and below the card, where the page fades out or something floats
 * @returns The new place to scroll to, or null when the card is in sight already
 */
export const scrollToShow = (card: Span, seen: Span, margins: { top: number; bottom: number }): number | null => {
    const highest = card.y - margins.top;
    const lowest = card.y + card.height + margins.bottom - seen.height;
    // Its top matters more when it is too high for the page.
    if (highest < seen.y || lowest > highest) return seen.y === Math.max(0, highest) ? null : Math.max(0, highest);
    return lowest > seen.y ? lowest : null;
};
