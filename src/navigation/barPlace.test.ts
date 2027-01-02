import { barPlaceOf } from './barPlace';

const stateOf = (...names: string[]) => ({ index: names.length - 1, routes: names.map(name => ({ key: name, name })) });

describe('barPlaceOf', () => {
    it('stands over the tabs and over every page opened from them', () => {
        expect(barPlaceOf(stateOf('Tabs'))).toBe('tabs');
        expect(barPlaceOf(stateOf('Tabs', 'Settings', 'Settings'))).toBe('covered');
        expect(barPlaceOf(stateOf('Tabs', 'Settings', 'Conversation'))).toBe('conversation');
    });

    it('is hidden before there are tabs', () => {
        expect(barPlaceOf(undefined)).toBe('hidden');
        expect(barPlaceOf(stateOf('Welcome', 'ProfileSetup'))).toBe('hidden');
    });
});
