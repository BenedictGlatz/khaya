import { defineTranslations } from '@i18n/defineTranslations';

/** Texts of the steps card's own settings, under its row in the cards on Start. */
export default defineTranslations('StepsCardSettings', {
    en: {
        goal: 'Daily goal',
        less: 'Fewer steps',
        more: 'More steps',
        hint: '1,000 steps count as much as 7 minutes of easy cycling. The calorie target stays the same: walking is already in your activity hours.',
    },
    de: {
        goal: 'Tagesziel',
        less: 'Weniger Schritte',
        more: 'Mehr Schritte',
        hint: '1.000 Schritte zählen so viel wie 7 Minuten lockeres Radfahren. Das Kalorienziel bleibt gleich: Gehen steckt schon in deinen Aktivitätsstunden.',
    },
});
