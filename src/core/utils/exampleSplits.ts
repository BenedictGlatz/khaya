import { SPLIT_TEMPLATES, createSplit } from '@core/training';
import templateNames from '@core/training/splitTemplates.i18n';
import { loadTrainingSplits, saveTrainingSplit } from '@core/storage';
import i18n from '@i18n/i18n';

/**
 * Adds the example training plans, leaving out those whose name the user already has, so that a
 * second tap does not double them. The active plan stays the active one.
 * @returns How many were added, or null when one could not be saved
 */
export const addExampleSplits = async (): Promise<number | null> => {
    const name = (key: string): string => i18n.t(`${templateNames.namespace}:${key}`);
    const existing = await loadTrainingSplits();
    const missing = SPLIT_TEMPLATES.filter(template => !existing.some(split => split.name === name(template.id)));
    const now = Date.now();
    // One after the other: each save rewrites the stored splits.
    for (const [index, template] of missing.entries()) {
        // A millisecond apart, so the plans keep this order.
        const split = { ...createSplit(name(template.id), template, name), createdAt: new Date(now + index).toISOString() };
        if (!(await saveTrainingSplit(split))) return null;
    }
    return missing.length;
};
