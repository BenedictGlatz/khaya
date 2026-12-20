import { parseSvg } from './svgParser';

describe('parseSvg', () => {
    it('reads nested elements with their attributes', () => {
        const result = parseSvg(`<svg viewBox="0 0 48 48"><g fill='#FFFFFF'><circle r="1"/></g></svg>`);
        if (!result.ok) throw new Error(result.error);
        expect(result.root.name).toBe('svg');
        const group = result.root.children[0];
        expect(group?.attributes.get('fill')).toBe('#FFFFFF');
        expect(group?.children[0]?.name).toBe('circle');
    });

    it.each([
        ['an unclosed element', '<svg><g></svg>'],
        ['two roots', '<svg></svg><svg></svg>'],
        ['an unquoted value', '<svg viewBox=0></svg>'],
        ['a repeated attribute', '<svg a="1" a="2"></svg>'],
        ['a doctype', '<!DOCTYPE svg><svg></svg>'],
    ])('refuses %s', (_reason, text) => {
        expect(parseSvg(text).ok).toBe(false);
    });
});
