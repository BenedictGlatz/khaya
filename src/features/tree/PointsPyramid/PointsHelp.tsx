import React, { useState } from 'react';
import type { ReactElement } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import IconButton from '@shared/IconButton';
import { useTheme } from '@theme/ThemeContext';
import { MIN_TOUCH_TARGET } from '@theme/surfaces';
import { FONT_FAMILY } from '@theme/typography';
import { FOOT_TEXT } from '../engine/palette';
import PointsPyramid from './PointsPyramid';
import strings from './PointsPyramid.i18n';
import { usePyramidDay } from './usePyramidDay';

const MARK = '?';
const CIRCLE = 30;
const MARK_SIZE = 18;
const HEADER_MARK_SIZE = 22;
// The circle stands this far from the corner of the picture; the area for the finger reaches further.
const CORNER_GAP = 12;
const TOUCH_GAP = CORNER_GAP - (MIN_TOUCH_TARGET - CIRCLE) / 2;

/** Props of {@link PointsHelp}. */
export interface PointsHelpProps {
    /** In the upper right corner of the tree's picture, or among the buttons of a page's header. */
    place: 'picture' | 'header';
}

/**
 * The small question mark that opens the points pyramid (#623), together with its sheet.
 * @param props - Component props, see {@link PointsHelpProps}
 * @returns The button
 */
const PointsHelp = ({ place }: PointsHelpProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const [isOpen, setIsOpen] = useState(false);
    const day = usePyramidDay(isOpen);
    const open = (): void => setIsOpen(true);
    return (
        <>
            {place === 'picture' ? (
                <Pressable style={styles.corner} onPress={open} accessibilityRole="button" accessibilityLabel={t('help')} testID="points-help">
                    <View style={styles.circle}><Text style={[styles.mark, { color: FOOT_TEXT }]}>{MARK}</Text></View>
                </Pressable>
            ) : (
                <IconButton onPress={open} accessibilityLabel={t('help')} testID="points-help">
                    <Text style={[styles.headerMark, { color: colors.text }]}>{MARK}</Text>
                </IconButton>
            )}
            <PointsPyramid visible={isOpen} day={day} onClose={() => setIsOpen(false)} />
        </>
    );
};

const styles = StyleSheet.create({
    corner: { position: 'absolute', top: TOUCH_GAP, right: TOUCH_GAP, width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
    // Dark behind the light mark, as under the height: the sky of a world can be light.
    circle: { width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20, 19, 15, 0.72)' },
    mark: { fontFamily: FONT_FAMILY.display600, fontSize: MARK_SIZE, lineHeight: 22 },
    headerMark: { fontFamily: FONT_FAMILY.display600, fontSize: HEADER_MARK_SIZE, lineHeight: 26 },
});

export default PointsHelp;
