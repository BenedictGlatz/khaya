/**
 * Ends typing and text selection before a row is dragged (web). On the
 * iPhone a long press while text is selected, or inside a text field that has
 * the focus, is Safari's own gesture: it shows the magnifier to move the
 * selection or the cursor instead of letting the page see a long press. With
 * no selection and no field in focus, a long press is the page's again.
 */

// Whether an element takes typing: a text field, or editable content.
const isTextField = (element: Element | null): element is HTMLElement =>
    element instanceof HTMLInputElement
    || element instanceof HTMLTextAreaElement
    || (element instanceof HTMLElement && element.isContentEditable);

/**
 * Ends a text selection somewhere on the page, but leaves typing alone: a
 * selection inside the field being typed in is that field's own.
 */
export const clearTextSelection = (): void => {
    if (isTextField(document.activeElement)) return;
    window.getSelection()?.removeAllRanges();
};

/**
 * Ends any text selection, and leaves a text field that has the focus.
 */
export const releaseTextFocus = (): void => {
    const focused = document.activeElement;
    if (isTextField(focused)) focused.blur();
    window.getSelection()?.removeAllRanges();
};
