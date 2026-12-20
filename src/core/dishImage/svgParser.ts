/**
 * A small, strict reader for the subset of SVG a dish picture may use (#288).
 * Cloudflare Workers have no DOMParser, so the server and the app share this
 * one. It reads elements and their attributes into a tree and refuses
 * anything else outright (comments, CDATA, entities, text between elements),
 * so Claude sees what to fix instead of a picture silently changed.
 */

/** One element as read: its name, its attributes in order, and its children. */
export interface SvgNode {
    name: string;
    attributes: Map<string, string>;
    children: SvgNode[];
}

/** What reading gives: the root element, or why the text is no SVG this reader accepts. */
export type ParseResult = { ok: true; root: SvgNode } | { ok: false; error: string };

// An element's name or an attribute's: letters, digits, '-', ':' and '_'.
const NAME = /[A-Za-z_][\w:.-]*/y;
// One attribute: a name, '=', and a value in single or double quotes.
const ATTRIBUTE = /\s+([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"<]*)"|'([^'<]*)')/y;

/**
 * Reads an SVG text into a tree of elements.
 * @param text - The SVG as text
 * @returns The root element, or the first problem found
 */
export const parseSvg = (text: string): ParseResult => {
    if (text.includes('<!--')) return { ok: false, error: 'Comments are not allowed.' };
    if (text.includes('<![CDATA[')) return { ok: false, error: 'CDATA sections are not allowed.' };
    if (text.includes('&')) return { ok: false, error: 'Entities (&...;) are not allowed.' };
    if (/<[!?]/.test(text)) return { ok: false, error: 'Declarations, doctypes and processing instructions are not allowed.' };

    const stack: SvgNode[] = [];
    let root: SvgNode | null = null;
    let position = 0;

    while (position < text.length) {
        const nextTag = text.indexOf('<', position);
        const between = text.slice(position, nextTag < 0 ? text.length : nextTag);
        if (between.trim() !== '') return { ok: false, error: `Text is not allowed in a dish picture: "${between.trim().slice(0, 30)}".` };
        if (nextTag < 0) break;
        position = nextTag + 1;

        // A closing tag: it must close the element opened last.
        if (text[position] === '/') {
            NAME.lastIndex = position + 1;
            const name = NAME.exec(text)?.[0];
            const end = text.indexOf('>', position);
            if (!name || end < 0 || text.slice(NAME.lastIndex, end).trim() !== '') return { ok: false, error: 'A closing tag is malformed.' };
            const open = stack.pop();
            if (!open || open.name !== name) return { ok: false, error: `</${name}> does not close the element opened last.` };
            position = end + 1;
            continue;
        }

        // An opening or self-closing tag with its attributes.
        NAME.lastIndex = position;
        const name = NAME.exec(text)?.[0];
        if (!name) return { ok: false, error: 'A tag has no element name.' };
        position = NAME.lastIndex;
        const attributes = new Map<string, string>();
        for (;;) {
            ATTRIBUTE.lastIndex = position;
            const match = ATTRIBUTE.exec(text);
            if (!match) break;
            const attributeName = match[1] ?? '';
            if (attributes.has(attributeName)) return { ok: false, error: `<${name}> has the attribute ${attributeName} twice.` };
            attributes.set(attributeName, match[2] ?? match[3] ?? '');
            position = ATTRIBUTE.lastIndex;
        }
        const rest = /\s*(\/?)>/y;
        rest.lastIndex = position;
        const closing = rest.exec(text);
        if (!closing) return { ok: false, error: `<${name}> is malformed: attributes need quoted values ("...").` };
        position = rest.lastIndex;

        const node: SvgNode = { name, attributes, children: [] };
        const parent = stack[stack.length - 1];
        if (parent) parent.children.push(node);
        else if (root) return { ok: false, error: 'There must be exactly one <svg> element around everything.' };
        else root = node;
        if (closing[1] !== '/') stack.push(node);
    }

    if (stack.length > 0) return { ok: false, error: `<${stack[stack.length - 1]?.name}> is never closed.` };
    if (!root) return { ok: false, error: 'There is no <svg> element.' };
    return { ok: true, root };
};
