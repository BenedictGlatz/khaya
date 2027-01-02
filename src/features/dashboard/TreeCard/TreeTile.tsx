import React from 'react';
import type { ReactElement } from 'react';
import { stageAt, stageName } from '@core/tree';
import Tile from '@features/dashboard/Tile';
import { useTreeOnStart } from '@features/dashboard/useTreeOnStart';
import { useSceneTexts } from '@features/tree/TreeScene/useSceneTexts';
import { useTranslations } from '@i18n/useTranslations';
import strings from './TreeCard.i18n';

/** Props of {@link TreeTile}. */
export interface TreeTileProps {
    /** Opens the tree's page. */
    onOpen: () => void;
}

/**
 * The tree as a small tile (#563): its height, and the points that wait or its stage. A tap opens the tree, where it can be watered;
 * before the planting its page begins with the choice of a seed.
 * @param props - Component props, see {@link TreeTileProps}
 * @returns The tile
 */
const TreeTile = ({ onOpen }: TreeTileProps): ReactElement => {
    const { t } = useTranslations(strings);
    const tree = useTreeOnStart();
    const texts = useSceneTexts(tree?.planting?.seed ?? 'moon');
    if (!tree?.planting) return <Tile title={t('title')} value={tree ? t('seed') : ''} note={tree ? t('choose') : ''} onPress={onOpen} testID="tree-tile" />;
    const waiting = tree.waitingPoints;
    return (
        <Tile
            title={t('title')}
            value={texts.height(tree.heightCm)}
            note={waiting > 0 ? t('waiting', { count: waiting }) : texts.stage(stageName(stageAt(tree.heightCm)))}
            noteAccent={waiting > 0}
            onPress={onOpen}
            testID="tree-tile"
        />
    );
};

export default TreeTile;
