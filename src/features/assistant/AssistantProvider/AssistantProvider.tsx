import React, { createContext, useContext } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { Assistant } from '@features/assistant/assistantTypes';
import { useAssistant } from '@features/assistant/useAssistant';

const AssistantContext = createContext<Assistant | null>(null);

/** Props of {@link AssistantProvider}. */
export interface AssistantProviderProps {
    children: ReactNode;
}

/**
 * The one chameleon of the app. Its bubble on the bar and the page with the conversation show the same state, so a
 * turn begun in one goes on in the other (#614). It lies outside what is mounted afresh after a sync.
 * @param props - Component props, see {@link AssistantProviderProps}
 * @returns The children
 */
const AssistantProvider = ({ children }: AssistantProviderProps): ReactElement => (
    <AssistantContext.Provider value={useAssistant()}>{children}</AssistantContext.Provider>
);

/**
 * The chameleon's state and actions.
 * @returns See {@link Assistant}
 */
export const useAssistantContext = (): Assistant => {
    const assistant = useContext(AssistantContext);
    if (!assistant) throw new Error('useAssistantContext needs an AssistantProvider around it.');
    return assistant;
};

export default AssistantProvider;
