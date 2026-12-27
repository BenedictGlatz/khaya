import React, { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

/** What the introduction points at. */
export type IntroTargetName = 'flow' | 'day' | 'create' | 'exercises' | 'muscles';

/** Finds a target on the screen. */
export interface IntroTargetMap {
    set: (name: IntroTargetName, view: View | null) => void;
    get: (name: IntroTargetName) => View | null;
}

const TargetsContext = createContext<IntroTargetMap | null>(null);

/**
 * The targets of the introduction below it.
 * @returns A map that stays the same
 */
export const useIntroTargets = (): IntroTargetMap => {
    const views = useRef(new Map<IntroTargetName, View>());
    return useMemo(() => ({
        set: (name, view) => {
            if (view) views.current.set(name, view);
            else views.current.delete(name);
        },
        get: name => views.current.get(name) ?? null,
    }), []);
};

/** Hands the targets down to those who mark them. */
export const IntroTargetsProvider = TargetsContext.Provider;

/** Props of {@link IntroTarget}. */
export interface IntroTargetProps {
    name: IntroTargetName;
    style?: StyleProp<ViewStyle>;
    children: ReactNode;
}

/**
 * Marks what the introduction points at: exactly as large as what is in it.
 * @param props - Component props, see {@link IntroTargetProps}
 * @returns The children in a view
 */
export const IntroTarget = ({ name, style, children }: IntroTargetProps): ReactElement => {
    const targets = useContext(TargetsContext);
    const ref = useRef<View>(null);
    useEffect(() => {
        targets?.set(name, ref.current);
        return () => targets?.set(name, null);
    }, [targets, name]);
    return <View ref={ref} collapsable={false} style={style}>{children}</View>;
};
