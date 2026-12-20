/**
 * The gate every dish picture passes (#288, ADR 0025), on the MCP server
 * before it is stored and in the app before it is saved or drawn. It accepts a
 * small subset of SVG in the house style and gives back the picture rewritten
 * from scratch, never the text it was given: only known elements and
 * attributes, in a fixed order, with short numbers.
 */
import { parseSvg } from './svgParser';
import type { SvgNode } from './svgParser';
import { checkColor, checkNumber, checkPathData, checkPoints, checkTransform } from './svgValues';
import type { ValueResult } from './svgValues';

/** The outcome: the picture as it will be stored, or every problem found. */
export type DishImageCheck = { ok: true; svg: string } | { ok: false; errors: string[] };

/** The only drawing area a dish picture may use. */
export const DISH_IMAGE_VIEW_BOX = '0 0 48 48';
/** The most shapes and groups a dish picture may have. */
export const DISH_IMAGE_MAX_ELEMENTS = 30;
/** The longest a dish picture may be, in characters. */
export const DISH_IMAGE_MAX_LENGTH = 6 * 1024;
/** The thinnest and the thickest line a dish picture may draw. */
export const DISH_IMAGE_STROKE_WIDTH = Object.freeze({ min: 1, max: 3 });

// What every shape and group may carry, in the order the stored picture writes it.
const PAINT = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'transform'] as const;

// The attributes of each element, in the order the stored picture writes them.
const ELEMENT_ATTRIBUTES: Record<string, readonly string[]> = {
    g: PAINT,
    path: ['d', ...PAINT],
    circle: ['cx', 'cy', 'r', ...PAINT],
    ellipse: ['cx', 'cy', 'rx', 'ry', ...PAINT],
    rect: ['x', 'y', 'width', 'height', 'rx', 'ry', ...PAINT],
    line: ['x1', 'y1', 'x2', 'y2', ...PAINT],
    polyline: ['points', ...PAINT],
    polygon: ['points', ...PAINT],
};

// Elements that are refused with a reason of their own.
const REFUSED_ELEMENTS: Record<string, string> = {
    text: 'Text is not allowed in a dish picture.',
    tspan: 'Text is not allowed in a dish picture.',
    image: 'Embedded images are not allowed: draw with shapes.',
    use: '<use> is not allowed: draw each shape itself.',
    script: 'Scripts are not allowed.',
    foreignObject: '<foreignObject> is not allowed.',
    linearGradient: 'Gradients are not allowed: use flat palette colours.',
    radialGradient: 'Gradients are not allowed: use flat palette colours.',
    style: '<style> is not allowed: use fill and stroke attributes.',
};

// Lines need a stroke to be seen; they never take a fill.
const LINE_ELEMENTS: ReadonlySet<string> = new Set(['line', 'polyline']);
// The size attributes that cannot be negative.
const NON_NEGATIVE: ReadonlySet<string> = new Set(['r', 'rx', 'ry', 'width', 'height']);

/** The paint a shape inherits from the groups around it. */
interface InheritedPaint {
    fill: boolean;
    stroke: boolean;
}

// Checks one attribute's value and rewrites it.
const checkAttribute = (element: string, name: string, value: string): ValueResult => {
    switch (name) {
        case 'fill':
        case 'stroke':
            return checkColor(value);
        case 'stroke-width': {
            const width = checkNumber(value);
            if (!width.ok) return width;
            const number = Number(width.value);
            const { min, max } = DISH_IMAGE_STROKE_WIDTH;
            return number < min || number > max ? { ok: false, error: `stroke-width ${value} on <${element}> is outside ${min} to ${max}.` } : width;
        }
        case 'stroke-linecap':
            return ['butt', 'round', 'square'].includes(value) ? { ok: true, value } : { ok: false, error: `stroke-linecap "${value}" is not butt, round or square.` };
        case 'stroke-linejoin':
            return ['miter', 'round', 'bevel'].includes(value) ? { ok: true, value } : { ok: false, error: `stroke-linejoin "${value}" is not miter, round or bevel.` };
        case 'opacity':
            return checkNumber(value, 0, 1);
        case 'transform':
            return checkTransform(value);
        case 'd':
            return checkPathData(value);
        case 'points':
            return checkPoints(value);
        default:
            return checkNumber(value, NON_NEGATIVE.has(name) ? 0 : -Infinity);
    }
};

// Why an attribute is refused, with the reasons Claude most needs spelled out.
const refusedAttribute = (element: string, name: string): string => {
    const lower = name.toLowerCase();
    if (lower === 'href' || lower.endsWith(':href')) return `Links (${name}) are not allowed.`;
    if (lower.startsWith('on')) return `Event handlers (${name}) are not allowed.`;
    if (lower === 'style') return `The style attribute is not allowed on <${element}>: use fill, stroke and stroke-width.`;
    return `The attribute ${name} is not allowed on <${element}>.`;
};

/**
 * Checks a dish picture and writes it anew in the stored form.
 * @param svg - The picture as Claude drew it
 * @returns The picture to store, or every problem found
 */
export const validateDishImage = (svg: string): DishImageCheck => {
    if (svg.length > DISH_IMAGE_MAX_LENGTH) return { ok: false, errors: [`The picture is ${svg.length} characters long; at most ${DISH_IMAGE_MAX_LENGTH} are allowed.`] };
    if (/url\(/i.test(svg)) return { ok: false, errors: ['url() references (gradients, patterns, images) are not allowed: use flat palette colours.'] };
    const parsed = parseSvg(svg.trim());
    if (!parsed.ok) return { ok: false, errors: [parsed.error] };

    const errors: string[] = [];
    const root = parsed.root;
    if (root.name !== 'svg') return { ok: false, errors: [`The outermost element must be <svg>, not <${root.name}>.`] };
    for (const [name, value] of root.attributes) {
        if (name === 'viewBox') {
            if (value.trim().split(/[\s,]+/).join(' ') !== DISH_IMAGE_VIEW_BOX) errors.push(`viewBox must be "${DISH_IMAGE_VIEW_BOX}", not "${value}".`);
        } else if (name !== 'xmlns' || value !== 'http://www.w3.org/2000/svg') {
            errors.push(refusedAttribute('svg', name));
        }
    }
    if (!root.attributes.has('viewBox')) errors.push(`<svg> needs viewBox="${DISH_IMAGE_VIEW_BOX}".`);

    let elementCount = 0;
    const writeChildren = (parent: SvgNode, inherited: InheritedPaint): string => {
        let text = '';
        for (const node of parent.children) {
            elementCount += 1;
            text += writeElement(node, inherited);
        }
        return text;
    };

    // Checks one element and its children, and writes them in the stored form.
    const writeElement = (node: SvgNode, inherited: InheritedPaint): string => {
        const refusal = REFUSED_ELEMENTS[node.name];
        const allowed = ELEMENT_ATTRIBUTES[node.name];
        if (refusal || !allowed) {
            errors.push(refusal ?? `The element <${node.name}> is not allowed; use svg, g, path, circle, ellipse, rect, line, polyline or polygon.`);
            return '';
        }
        if (node.name !== 'g' && node.children.length > 0) errors.push(`<${node.name}> cannot hold other elements.`);

        const written = new Map<string, string>();
        for (const [name, value] of node.attributes) {
            if (!allowed.includes(name)) {
                errors.push(refusedAttribute(node.name, name));
                continue;
            }
            const result = checkAttribute(node.name, name, value);
            if (result.ok) written.set(name, result.value);
            else errors.push(`<${node.name}>: ${result.error}`);
        }

        const paint: InheritedPaint = { fill: inherited.fill || written.has('fill'), stroke: inherited.stroke || written.has('stroke') };
        if (node.name !== 'g') {
            // An unpainted shape would be drawn black, which is not in the palette.
            if (LINE_ELEMENTS.has(node.name)) {
                if (!paint.stroke) errors.push(`<${node.name}> needs a stroke colour from the palette.`);
            } else if (!paint.fill) {
                if (paint.stroke) written.set('fill', 'none');
                else errors.push(`<${node.name}> needs a fill colour from the palette (or fill="none" with a stroke).`);
            }
        }

        const attributes = allowed.filter(name => written.has(name)).map(name => ` ${name}="${written.get(name)}"`).join('');
        if (node.name === 'g') return `<g${attributes}>${writeChildren(node, paint)}</g>`;
        return `<${node.name}${attributes}/>`;
    };

    const body = writeChildren(root, { fill: false, stroke: false });
    if (elementCount > DISH_IMAGE_MAX_ELEMENTS) errors.push(`The picture has ${elementCount} elements; at most ${DISH_IMAGE_MAX_ELEMENTS} are allowed.`);
    if (elementCount === 0) errors.push('The picture draws nothing.');
    if (errors.length > 0) return { ok: false, errors };
    return { ok: true, svg: `<svg viewBox="${DISH_IMAGE_VIEW_BOX}">${body}</svg>` };
};
