import React from 'react';
import type { ReactElement } from 'react';
import InputField from '@shared/InputField';
import type { TimeFieldProps } from './TimeField.types';

/**
 * A field for a clock time. The native app types it on the number pad, with or without the colon; on the web, where the iPhone
 * runs the app (ADR 0012), TimeField.web.tsx opens the device's own clock wheel.
 * @param props - Component props, see `TimeFieldProps`
 * @returns The field
 */
const TimeField = (props: TimeFieldProps): ReactElement => <InputField {...props} keyboardType="number-pad" selectTextOnFocus />;

export default TimeField;
