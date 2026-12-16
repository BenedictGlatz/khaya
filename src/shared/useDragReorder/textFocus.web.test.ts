/**
 * @jest-environment jsdom
 */
import { clearTextSelection, releaseTextFocus } from './textFocus.web';

const paragraph = (text: string): HTMLParagraphElement => {
    const element = document.createElement('p');
    element.textContent = text;
    document.body.appendChild(element);
    return element;
};

const select = (element: Element): void => {
    const range = document.createRange();
    range.selectNodeContents(element);
    window.getSelection()?.addRange(range);
};

describe('text focus before a drag (web)', () => {
    afterEach(() => {
        document.body.innerHTML = '';
        window.getSelection()?.removeAllRanges();
    });

    it('ends a selection of text on the page', () => {
        select(paragraph('Some text to copy'));
        expect(window.getSelection()?.rangeCount).toBe(1);
        clearTextSelection();
        expect(window.getSelection()?.rangeCount).toBe(0);
    });

    it('leaves a field being typed in alone on a touch, but leaves it on picking a row up', () => {
        const field = document.createElement('input');
        document.body.appendChild(field);
        field.focus();

        clearTextSelection();
        expect(document.activeElement).toBe(field);

        releaseTextFocus();
        expect(document.activeElement).not.toBe(field);
    });
});
