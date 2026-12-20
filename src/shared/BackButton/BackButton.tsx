import React from 'react';
import type { ReactElement } from 'react';
import { useTheme } from '@theme/ThemeContext';
import { useTranslations } from '@i18n/useTranslations';
import common from '@i18n/common.i18n';
import IconButton from '@shared/IconButton';
import { BackIcon } from '@shared/icons';

/** Props of {@link BackButton}. */
export interface BackButtonProps {
    /** Called on a tap: go back, or close the page. */
    onPress: () => void;
    testID?: string;
}

/**
 * The round back arrow before a page's title (#243), on Settings' pages and on the forms that
 * edit a dish or an ingredient. Its screen-reader name is "Back".
 * @param props - Component props, see {@link BackButtonProps}
 * @returns The button
 */
const BackButton = ({ onPress, testID }: BackButtonProps): ReactElement => {
    const { colors } = useTheme();
    const { t } = useTranslations(common);
    return (
        <IconButton onPress={onPress} accessibilityLabel={t('common:back')} testID={testID}>
            <BackIcon color={colors.text} />
        </IconButton>
    );
};

export default BackButton;
