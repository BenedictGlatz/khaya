// The colours of the training tree, which only it uses. The accent and the texts come from the theme.

/** Every colour of the tree. */
export interface TreeColors {
    wood: string;
    woodShade: string;
    /** The rim of a hole. */
    rim: string;
    /** The twig on the far side of the trunk, between the wood and its shade. */
    farWood: string;
    hole: string;
    holeShade: string;
    moon: string;
    /** The foliage, from the front to the back. */
    foliage: { front: string; middle: string; back: string };
}

const DARK: TreeColors = {
    wood: '#6B5441',
    woodShade: '#584536',
    rim: '#86694F',
    farWood: '#614C3B',
    hole: '#3E2C20',
    holeShade: '#302218',
    moon: '#B8977A',
    foliage: { front: '#71835A', middle: '#596B47', back: '#445537' },
};

const LIGHT: TreeColors = {
    wood: '#B8977A',
    woodShade: '#A5846A',
    rim: '#D0B499',
    farWood: '#AE8D71',
    hole: '#6B503C',
    holeShade: '#59412F',
    moon: '#D9BFA6',
    foliage: { front: '#84A36C', middle: '#6A8B57', back: '#557547' },
};

/**
 * The colours of the tree.
 * @param isDarkMode - Whether the dark theme is on
 * @returns See {@link TreeColors}
 */
export const treeColors = (isDarkMode: boolean): TreeColors => (isDarkMode ? DARK : LIGHT);
