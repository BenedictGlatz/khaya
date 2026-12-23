import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import type { WeekPreset, WeekPresetDays } from '@core/storage/types';
import { playSound } from '@core/sound';
import { formatDateRange } from '@core/calculations';
import { useTranslations } from '@i18n/useTranslations';
import BottomSheet from '@shared/BottomSheet';
import SheetHeader from '@shared/SheetHeader';
import type { PlannerDay } from '@features/diet/plannerWeek';
import PresetMenuHome from '@features/diet/PresetMenuHome';
import SavePresetPage from '@features/diet/SavePresetPage';
import LoadPresetPage from '@features/diet/LoadPresetPage';
import CreatePresetPage from '@features/diet/CreatePresetPage';
import PresetDialogModal from '@features/diet/PresetDialogModal';
import type { PresetDialog } from '@features/diet/PresetDialogModal/PresetDialogModal';
import { useUsualMeals } from '@shared/useUsualMeals';
import { usePresetMenu } from './usePresetMenu';
import strings from './PresetMenuModal.i18n';

/** The sheet's pages. */
type PresetPage = 'menu' | 'save' | 'load' | 'create';

/** Props of {@link PresetMenuModal}. */
export interface PresetMenuModalProps {
    visible: boolean;
    /** The week the planner shows: what "save this week" saves and a preset loads into. */
    week: PlannerDay[];
    onClose: () => void;
    /** Called after a preset has been loaded into the week, so the planner re-reads it. */
    onPresetLoaded: () => void;
}

/**
 * The week-preset sheet (#243): save the displayed week, load a preset into it,
 * delete one, or build one from scratch. Its questions and messages show as
 * dialogs in the middle of the screen, with the sheet out of the way meanwhile.
 * @param props - Component props, see {@link PresetMenuModalProps}
 * @returns The rendered sheet
 */
const PresetMenuModal = ({ visible, week, onClose, onPresetLoaded }: PresetMenuModalProps): ReactElement => {
    const { t } = useTranslations(strings);
    const menu = usePresetMenu(week.map(day => day.date));
    const { refresh } = menu;
    const { usualMeals, reload: reloadUsualMeals } = useUsualMeals();
    const weekRange = formatDateRange(week.map(day => day.date));

    const [page, setPage] = useState<PresetPage>('menu');
    const [dialog, setDialog] = useState<PresetDialog | null>(null);

    // Every opening starts on the menu, with no message left over from last time.
    // Adjusted while rendering rather than in an effect; see AddIngredientModal.
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) {
            setPage('menu');
            setDialog(null);
        }
    }

    // Presets and dishes may have changed elsewhere since the last opening.
    useEffect(() => {
        if (visible) {
            void refresh();
            void reloadUsualMeals();
        }
        // `refresh` is a new function each render; only an opening should re-read.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    const handleSaveWeek = async (name: string): Promise<void> => {
        const result = await menu.saveWeek(name);
        if (result === 'empty') {
            setDialog({ kind: 'notice', title: t('emptyWeekTitle'), message: t('emptyWeekMessage') });
        } else if (result === 'saved') {
            setPage('menu');
            setDialog({ kind: 'done', title: t('savedTitle'), message: t('savedMessage', { name }) });
        }
    };

    const handleSaveDraft = async (name: string, days: WeekPresetDays): Promise<void> => {
        if (Object.keys(days).length === 0) {
            setDialog({ kind: 'notice', title: t('emptyPresetTitle'), message: t('emptyPresetMessage') });
            return;
        }
        if (await menu.saveDays(name, days)) {
            setPage('menu');
            setDialog({ kind: 'done', title: t('savedTitle'), message: t('createdMessage', { name }) });
        }
    };

    // Loading replaces the week, so it asks first; once confirmed the sheet closes.
    const handleLoad = (preset: WeekPreset): void => {
        setDialog({
            kind: 'load',
            title: t('loadPresetTitle', { name: preset.name }),
            message: t('loadPresetMessage', { range: weekRange }),
            confirmText: t('load'),
            onConfirm: () => {
                setDialog(null);
                onClose();
                void menu.applyPreset(preset).then(loaded => {
                    if (!loaded) return;
                    playSound('week');
                    onPresetLoaded();
                });
            },
        });
    };

    const handleDelete = (preset: WeekPreset): void => {
        setDialog({
            kind: 'delete',
            title: t('deletePresetTitle', { name: preset.name }),
            message: t('deletePresetMessage'),
            confirmText: t('common:delete'),
            onConfirm: () => {
                setDialog(null);
                void menu.deletePreset(preset);
            },
        });
    };

    // The create page is a page of its own; the sheet holds the others.
    const titles: Record<Exclude<PresetPage, 'create'>, string> = {
        menu: t('weekPresets'),
        save: t('saveTitle'),
        load: t('loadTitle'),
    };
    const sheetPage = page === 'create' ? null : page;

    return (
        <>
            <BottomSheet
                visible={visible && dialog === null && sheetPage !== null}
                onClose={onClose}
                avoidKeyboard
                // A stray tap must not lose a name being typed or a preset being built.
                dismissOnBackdrop={page === 'menu' || page === 'load'}
                testID="preset-sheet"
            >
                <SheetHeader title={sheetPage ? titles[sheetPage] : ''} onClose={onClose} closeTestID="preset-close" />
                {page === 'menu' && (
                    <PresetMenuHome
                        weekRange={weekRange}
                        onSaveWeek={() => setPage('save')}
                        onLoad={() => setPage('load')}
                        onCreate={() => setPage('create')}
                    />
                )}
                {page === 'save' && <SavePresetPage isBusy={menu.isBusy} onSave={name => void handleSaveWeek(name)} />}
                {page === 'load' && <LoadPresetPage presets={menu.presets} onLoad={handleLoad} onDelete={handleDelete} />}
            </BottomSheet>
            {/* Mounted for as long as the page is open, so each visit starts empty; it stays
                mounted while a dialog shows over it, so a notice does not lose the preset being built. */}
            {page === 'create' && (
                <CreatePresetPage
                    visible={visible && dialog === null}
                    week={week}
                    dishes={menu.dishes}
                    usualMeals={usualMeals}
                    isBusy={menu.isBusy}
                    onSave={(name, days) => void handleSaveDraft(name, days)}
                    onBack={() => setPage('menu')}
                />
            )}
            <PresetDialogModal dialog={visible ? dialog : null} onDismiss={() => setDialog(null)} />
        </>
    );
};

export default PresetMenuModal;
