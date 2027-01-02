import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import AssistantLayer from '@features/assistant/AssistantLayer';
import { useAssistantContext } from '@features/assistant/AssistantProvider';
import type { BarPlace } from './barPlace';
import { useHasCoverButton } from '@shared/BarButton/coverButton';
import { usePagerBar } from './pagerBar';

/** Props of {@link AssistantOnBar}. */
export interface AssistantOnBarProps {
    place: BarPlace;
    /** Opens the settings of the AI. */
    onSetUp: () => void;
    /** Opens the page with the conversation. */
    onOpen: () => void;
}

/**
 * The chameleon on the bottom bar, over the tabs and every page opened from them (ADR 0088). It follows the pager by itself, so that turning a page does not draw the whole app again.
 * @param props - Component props, see {@link AssistantOnBarProps}
 * @returns The chameleon's layer, or nothing over the page with the conversation, which has the chameleon itself
 */
const AssistantOnBar = ({ place, onSetUp, onOpen }: AssistantOnBarProps): ReactElement | null => {
    const bar = usePagerBar();
    const hasCoverButton = useHasCoverButton();
    const { leave } = useAssistantContext();
    const isTalking = place === 'conversation';
    // An answer that was read on the page does not open the bubble afterwards. Noticed here and not by the page, which
    // is also mounted afresh after a sync.
    const wasTalking = useRef(isTalking);
    useEffect(() => {
        if (wasTalking.current && !isTalking) leave();
        wasTalking.current = isTalking;
    }, [isTalking, leave]);
    if (isTalking) return null;
    // The pantry has its shopping list as a wide button above the bar, and the list its purchase.
    const isOnButton = place === 'tabs' ? bar?.activeTab === 'pantry' : hasCoverButton;
    return <AssistantLayer isOffered={place !== 'hidden'} isOnButton={isOnButton} onSetUp={onSetUp} onOpen={onOpen} />;
};

export default AssistantOnBar;
