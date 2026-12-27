import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';
import Button from '@shared/Button';
import { PlusIcon } from '@shared/icons';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import { TEXT } from '@theme/typography';
import { IntroTarget } from '../PlanIntro';
import DoneButton from './DoneButton';
import strings from './PlanSheet.i18n';

/** Props of {@link FlowFooter}. */
export interface FlowFooterProps {
    /** Makes a new training. */
    onNew: () => void;
    /** Closes the sheet. */
    onDone: () => void;
}

/**
 * The buttons below a schedule: one makes a training, one is done with the sheet.
 * @param props - Component props, see {@link FlowFooterProps}
 * @returns The buttons
 */
const FlowFooter = ({ onNew, onDone }: FlowFooterProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    return (
        <>
            <IntroTarget name="create" style={styles.create}>
                <Button variant="secondary" title={t('createTraining')} icon={<PlusIcon color={colors.text} size={19} strokeWidth={2.8} />} onPress={onNew} style={styles.button} textStyle={styles.text} testID="flow-new" />
            </IntroTarget>
            <DoneButton title={t('finished')} onPress={onDone} testID="flow-done" />
        </>
    );
};

const styles = StyleSheet.create({
    create: { flex: 1.6 },
    button: { minHeight: 52, borderRadius: 26, paddingHorizontal: 4 },
    text: { fontSize: TEXT.button.fontSize },
});

export default FlowFooter;
