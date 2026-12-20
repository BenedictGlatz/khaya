import { validateDishImage } from './validateDishImage';
import { DISH_IMAGE_REFERENCES } from './references';

// A picture around the shapes given, in the allowed frame.
const picture = (shapes: string, svgAttributes = 'viewBox="0 0 48 48"'): string => `<svg ${svgAttributes}>${shapes}</svg>`;
const DOT = '<circle cx="24" cy="24" r="4" fill="#E2B067"/>';

// The errors for a picture, failing the test when it passes.
const errorsOf = (svg: string): string[] => {
    const result = validateDishImage(svg);
    if (result.ok) throw new Error(`expected a refusal, got ${result.svg}`);
    return result.errors;
};

describe('validateDishImage', () => {
    it.each(DISH_IMAGE_REFERENCES.map(reference => [reference.dish, reference.svg]))('accepts the reference picture of %s', (_dish, svg) => {
        expect(validateDishImage(svg).ok).toBe(true);
    });

    it('writes the picture anew, and the same again when checked twice', () => {
        const first = validateDishImage('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0,0,48,48">\n  <circle fill="#e2b067" r="4.0000" cy="24" cx="24.123"/>\n</svg>');
        expect(first).toEqual({ ok: true, svg: '<svg viewBox="0 0 48 48"><circle cx="24.12" cy="24" r="4" fill="#E2B067"/></svg>' });
        if (!first.ok) return;
        expect(validateDishImage(first.svg)).toEqual(first);
    });

    it('keeps every reference stable when checked twice', () => {
        for (const reference of DISH_IMAGE_REFERENCES) {
            const once = validateDishImage(reference.svg);
            if (!once.ok) throw new Error(reference.dish);
            expect(validateDishImage(once.svg)).toEqual(once);
        }
    });

    it('gives a stroked shape without fill an explicit fill of none', () => {
        expect(validateDishImage(picture('<path d="M9 28.5 H39" stroke="#F49A8F" stroke-width="1.8"/>')))
            .toEqual({ ok: true, svg: '<svg viewBox="0 0 48 48"><path d="M 9 28.5 H 39" fill="none" stroke="#F49A8F" stroke-width="1.8"/></svg>' });
    });

    it('lets shapes take their paint from a group', () => {
        expect(validateDishImage(picture('<g fill="#7DB66A" transform="translate(2, 3) rotate(10)"><circle cx="20" cy="20" r="2"/></g>')).ok).toBe(true);
    });

    it.each([
        ['a colour outside the palette', picture('<circle cx="24" cy="24" r="4" fill="#123456"/>'), 'not in the palette'],
        ['a url() reference', picture('<circle cx="24" cy="24" r="4" fill="url(#g)"/>'), 'url()'],
        ['a link', picture(`<path d="M0 0 L1 1" fill="#E2B067" href="x"/>`), 'Links'],
        ['an event handler', picture('<circle cx="24" cy="24" r="4" fill="#E2B067" onclick="x"/>'), 'Event handlers'],
        ['a style attribute', picture('<circle cx="24" cy="24" r="4" style="fill:red"/>'), 'style attribute'],
        ['text', picture('<text x="1" y="1">Hi</text>'), 'Text'],
        ['an image', picture('<image x="1" y="1"/>'), 'Embedded images'],
        ['use', picture('<use x="1"/>'), '<use>'],
        ['a script', picture('<script></script>'), 'Scripts'],
        ['a foreignObject', picture('<foreignObject></foreignObject>'), 'foreignObject'],
        ['a gradient', picture('<linearGradient></linearGradient>'), 'Gradients'],
        ['a comment', picture(`<!-- hi -->${DOT}`), 'Comments'],
        ['CDATA', picture(`<![CDATA[x]]>${DOT}`), 'CDATA'],
        ['an entity', picture('<circle cx="24" cy="24" r="4" fill="&#35;E2B067"/>'), 'Entities'],
        ['more than 30 elements', picture(DOT.repeat(31)), '31 elements'],
        ['more than 6 KB', picture(`<path d="M0 0${' L1 1'.repeat(1300)}" fill="#E2B067"/>`), 'characters long'],
        ['a stroke too thin', picture('<path d="M0 0 L9 9" stroke="#E2B067" stroke-width="0.5"/>'), 'stroke-width'],
        ['a stroke too thick', picture('<path d="M0 0 L9 9" stroke="#E2B067" stroke-width="4"/>'), 'stroke-width'],
        ['another viewBox', picture(DOT, 'viewBox="0 0 100 100"'), 'viewBox must be'],
        ['an unknown element', picture('<marker/>'), 'not allowed'],
        ['an unknown attribute', picture('<circle cx="24" cy="24" r="4" fill="#E2B067" filter="x"/>'), 'filter is not allowed'],
        ['a matrix transform', picture('<circle cx="24" cy="24" r="4" fill="#E2B067" transform="matrix(1 0 0 1 0 0)"/>'), 'matrix()'],
        ['a shape without paint', picture('<circle cx="24" cy="24" r="4"/>'), 'needs a fill'],
        ['broken path data', picture('<path d="M0 0 C1 1" fill="#E2B067"/>'), 'groups of 6'],
        ['text between elements', picture(`hello${DOT}`), 'Text is not allowed'],
        ['an empty picture', picture(''), 'draws nothing'],
    ])('refuses %s', (_reason, svg, message) => {
        expect(errorsOf(svg).join('\n')).toContain(message);
    });

    it('names every problem at once', () => {
        const errors = errorsOf(picture('<circle cx="24" cy="24" r="4" fill="#123456" style="x"/><rect x="1" y="1" width="-2" height="2" fill="#E2B067"/>'));
        expect(errors.length).toBeGreaterThanOrEqual(3);
    });
});
