import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { TEXT } from '@theme/typography';

const SIZE = 24;

/** Props of {@link CountBadge}. */
export interface CountBadgeProps {
    count: number;
    testID?: string;
}

/**
 * A number on the accent: how many exercises of a tile or a heading are in the training.
 * @param props - Component props, see {@link CountBadgeProps}
 * @returns The badge
 */
const CountBadge = ({ count, testID }: CountBadgeProps): ReactElement => {
    const { colors } = useTheme();
    return (
        <View style={[styles.badge, { backgroundColor: colors.primary }]}>
            <Text style={[styles.number, { color: colors.onPrimary }]} testID={testID}>{count}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    badge: { minWidth: SIZE, height: SIZE, borderRadius: SIZE / 2, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center' },
    number: { ...TEXT.link, fontSize: 14 },
});

export default CountBadge;
