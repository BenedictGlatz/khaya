import React from 'react';
import type { ReactElement } from 'react';
import { Text } from 'react-native';
import type { TextProps } from 'react-native';
import { useSettingInfo } from '@shared/useSettingInfo';

/** Props of {@link SettingHint}: those of a text. */
export type SettingHintProps = TextProps;

/**
 * An explanation in the settings: what a setting does. Not shown while the user has switched the
 * hints off (#400), so nothing they need goes here: results, states and warnings are plain texts.
 * @param props - Component props, see {@link SettingHintProps}
 * @returns The text, or nothing
 */
const SettingHint = (props: SettingHintProps): ReactElement | null =>
    (useSettingInfo().hints ? <Text {...props} /> : null);

export default SettingHint;
