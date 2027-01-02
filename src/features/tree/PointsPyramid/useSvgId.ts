import { useId } from 'react';

/** Names for the parts of a drawing that others refer to. */
export interface SvgIds {
    id: (name: string) => string;
    url: (name: string) => string;
}

/**
 * Ids for clip paths and gradients, which must differ between all drawings of a page.
 * @param prefix - What the drawing is
 * @returns Makes an id of a name, and the reference to it
 */
export const useSvgId = (prefix: string): SvgIds => {
    // React's ids contain colons, which some renderers reject.
    const unique = `${prefix}${useId().replace(/[^A-Za-z0-9]/g, '')}`;
    const id = (name: string): string => `${unique}${name}`;
    return { id, url: name => `url(#${id(name)})` };
};
