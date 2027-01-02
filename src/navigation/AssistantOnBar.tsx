import React from 'react';
import type { ReactElement } from 'react';
import AssistantLayer from '@features/assistant/AssistantLayer';
import type { BarPlace } from './barPlace';
import { useHasCoverButton } from '@shared/BarButton/coverButton';
import { usePagerBar } from './pagerBar';

/** Props of {@link AssistantOnBar}. */
export interface AssistantOnBarProps {
    place: BarPlace;
    /** Opens the settings of the AI. */
    onSetUp: () => void;
}

/**
 * The chameleon on the bottom bar, over the tabs and every page opened from them (ADR 0088). It follows the pager by itself, so that turning a page does not draw the whole app again.
 * @param props - Component props, see {@link AssistantOnBarProps}
 * @returns The chameleon's layer
 */
const AssistantOnBar = ({ place, onSetUp }: AssistantOnBarProps): ReactElement => {
    const bar = usePagerBar();
    const hasCoverButton = useHasCoverButton();
    // The pantry has its shopping list as a wide button above the bar, and the list its purchase.
    const isOnButton = place === 'tabs' ? bar?.activeTab === 'pantry' : hasCoverButton;
    return <AssistantLayer isOffered={place !== 'hidden'} isOnButton={isOnButton} onSetUp={onSetUp} />;
};

export default AssistantOnBar;
