import { defineTranslations } from '@i18n/defineTranslations';

/** What the chameleon says by itself, without the AI, and its buttons, in the bubble and on the page with the conversation. */
export default defineTranslations('assistantWords', {
    en: {
        listening: 'I\'m all eyes. Both of them.', write: 'Write', photo: 'Take a photo', photoAdded: 'Got it in sight. Anything I should know?', photoPlaceholder: 'Half of it, with oat milk', photoShown: 'Your photo', working: 'Taking aim …', typing: 'What shall I catch?', placeholder: 'Two glasses of water', send: 'Send',
        setupKey: 'I can\'t talk yet. I need an AI for that. Set it up?', setupKeyHint: 'You need a key from an AI provider, such as NEAR AI. You pay there for what you use.',
        setupModel: 'Nearly there. Which model shall I think with?', setUp: 'Set up', settings: 'Settings', later: 'Later', hide: 'Hide',
        hidden: 'Well camouflaged, as of now. You bring me back under Settings → AI chat.',
        undo: 'Undo', fine: 'Great', reply: 'Reply', again: 'Again', yes: 'Yes', delete: 'Delete', more: 'and {{count}} more', takenBack: 'Taken back', alreadyDone: 'This was done before that:',
        undone: 'Tongue back. All as it was.', notUndone: 'That has changed since, so I left it alone.',
        address: 'The address in the settings is not right.', offline: 'No net. I must be too well hidden.', key: 'The provider doesn\'t know my key any more. Please check it in the settings.',
        credit: 'The credit with the AI provider is used up.', busy: 'The AI is busy. Try again in a moment.', refused: 'The AI turned that down. Another model may help.',
        signedOut: 'You are signed out. Please reload the app.', tools: 'I can\'t reach your data right now.', nothingHeard: 'I saw you, but heard nothing. Once more?',
        noMicrophone: 'I can\'t listen here. Write to me instead.', microphoneDenied: 'I\'m not allowed to use the microphone. Allow it in the browser\'s settings, or write to me.',
        cannotHear: 'This provider can\'t understand speech. Write to me instead.', cannotSee: 'This model can\'t see pictures. Choose another one in the settings.', photoUnreadable: 'I can\'t open that picture. Try another one.',
        tooLong: 'I got tangled up in the branches. Try a smaller piece.', cancelled: 'Stopped.',
        passedLimit: 'By the way: I have cost you more than {{limit}} this month. That was your limit.',
    },
    de: {
        listening: 'Ich bin ganz Auge. Sogar beide.', write: 'Schreiben', photo: 'Foto machen', photoAdded: 'Im Visier. Muss ich dazu was wissen?', photoPlaceholder: 'Die Hälfte, mit Hafermilch', photoShown: 'Dein Foto', working: 'Ich ziele noch …', typing: 'Was soll ich schnappen?', placeholder: 'Zwei Gläser Wasser', send: 'Senden',
        setupKey: 'Noch kann ich nicht sprechen. Dafür brauche ich eine KI. Einrichten?', setupKeyHint: 'Du brauchst einen Schlüssel von einem KI-Anbieter, zum Beispiel NEAR AI. Dort zahlst du nach Nutzung.',
        setupModel: 'Fast fertig. Mit welchem Modell soll ich denken?', setUp: 'Einrichten', settings: 'Einstellungen', later: 'Später', hide: 'Ausblenden',
        hidden: 'Ab jetzt bin ich gut getarnt. Unter Einstellungen → KI-Chat holst du mich zurück.',
        undo: 'Rückgängig', fine: 'Passt', reply: 'Antworten', again: 'Nochmal', yes: 'Ja', delete: 'Löschen', more: 'und {{count}} weitere', takenBack: 'Zurückgenommen', alreadyDone: 'Das war schon erledigt:',
        undone: 'Zunge zurück. Alles wie vorher.', notUndone: 'Das hat sich seitdem geändert, also lasse ich es so.',
        address: 'Die Adresse in den Einstellungen stimmt nicht.', offline: 'Kein Netz. Ich bin wohl zu gut getarnt.', key: 'Der Anbieter kennt meinen Schlüssel nicht mehr. Prüf ihn bitte in den Einstellungen.',
        credit: 'Das Guthaben beim KI-Anbieter ist aufgebraucht.', busy: 'Die KI ist gerade überlastet. Versuch es gleich noch einmal.', refused: 'Die KI hat das abgelehnt. Vielleicht hilft ein anderes Modell.',
        signedOut: 'Du bist abgemeldet. Lade die App bitte neu.', tools: 'Ich komme gerade nicht an deine Daten.', nothingHeard: 'Ich habe dich gesehen, aber nichts gehört. Nochmal?',
        noMicrophone: 'Hier kann ich nicht zuhören. Schreib mir einfach.', microphoneDenied: 'Ich darf das Mikrofon nicht benutzen. Erlaub es in den Browser-Einstellungen oder schreib mir.',
        cannotHear: 'Dieser Anbieter versteht keine Sprache. Schreib mir einfach.', cannotSee: 'Dieses Modell kann keine Bilder sehen. Wähl in den Einstellungen ein anderes.', photoUnreadable: 'Das Bild bekomme ich nicht auf. Versuch ein anderes.',
        tooLong: 'Ich habe mich im Geäst verheddert. Versuch ein kleineres Stück.', cancelled: 'Abgebrochen.',
        passedLimit: 'Übrigens: Diesen Monat habe ich dich schon über {{limit}} gekostet. Das war dein Limit.',
    },
});
