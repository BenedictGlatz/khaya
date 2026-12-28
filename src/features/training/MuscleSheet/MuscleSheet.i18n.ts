import { defineTranslations } from '@i18n/defineTranslations';

/** The texts of the sheet with where a muscle's sets come from. `the_…` names the muscle inside a sentence. */
export default defineTranslations('MuscleSheet', {
    en: {
        from: 'Sets per week from these exercises', none: 'No exercise of the plan trains this muscle yet.', onlyEndurance: 'Only endurance so far, no strength training for this muscle.',
        endurance: 'Endurance', perWeek: '{{minutes}} per week, {{effort}}', total: 'Load altogether',
        strengthDoes: 'Muscles get bigger and stronger.', enduranceDoes: 'Heart and circulation get fitter, muscles last longer but hardly grow.',
        whole: 'counts fully', part: 'counts {{percent}} %', times: '{{times}} × a week', drops_one: 'with {{count}} drop set', drops_other: 'with {{count}} drop sets', makes: 'makes {{sets}}',
        fewer: 'One set less of {{name}}', more: 'One set more of {{name}}',
        hits: 'Hits {{muscle}} fully', add: 'Add {{name}}', toTraining: 'To which training?',
        the_chest: 'the chest', the_abs: 'the abs', the_biceps: 'the biceps', the_brachialis: 'the brachialis', the_forearms: 'the forearms',
        the_frontDelts: 'the front delts', the_sideDelts: 'the side delts', the_rearDelts: 'the rear delts', the_triceps: 'the triceps',
        the_traps: 'the traps', the_lats: 'the lats', the_teres: 'the teres', the_lowerBack: 'the lower back', the_quads: 'the quads',
        the_glutes: 'the glutes', the_adductors: 'the adductors', the_hamstrings: 'the hamstrings', the_calves: 'the calves',
    },
    de: {
        from: 'Sätze pro Woche aus diesen Übungen', none: 'Noch keine Übung im Plan trainiert diesen Muskel.', onlyEndurance: 'Bisher nur Ausdauer, kein Krafttraining für diesen Muskel.',
        endurance: 'Ausdauer', perWeek: '{{minutes}} pro Woche, {{effort}}', total: 'Belastung insgesamt',
        strengthDoes: 'Muskeln werden größer und stärker.', enduranceDoes: 'Herz und Kreislauf werden fitter, Muskeln halten länger durch, wachsen aber kaum.',
        whole: 'zählt ganz', part: 'zählt zu {{percent}} %', times: '{{times}} × pro Woche', drops_one: 'mit {{count}} Dropsatz', drops_other: 'mit {{count}} Dropsätzen', makes: 'ergibt {{sets}}',
        fewer: 'Ein Satz weniger {{name}}', more: 'Ein Satz mehr {{name}}',
        hits: 'Trifft {{muscle}} ganz', add: '{{name}} hinzufügen', toTraining: 'Zu welchem Training?',
        the_chest: 'die Brust', the_abs: 'den Bauch', the_biceps: 'den Bizeps', the_brachialis: 'den Brachialis', the_forearms: 'die Unterarme',
        the_frontDelts: 'die vordere Schulter', the_sideDelts: 'die seitliche Schulter', the_rearDelts: 'die hintere Schulter', the_triceps: 'den Trizeps',
        the_traps: 'den Trapez', the_lats: 'den Latissimus', the_teres: 'den Teres', the_lowerBack: 'den unteren Rücken', the_quads: 'den Quadrizeps',
        the_glutes: 'das Gesäß', the_adductors: 'die Adduktoren', the_hamstrings: 'den Beinbeuger', the_calves: 'die Waden',
    },
});
