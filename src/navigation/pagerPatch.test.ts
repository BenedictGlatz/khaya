import { readFileSync } from 'fs';
import { join } from 'path';

// The web tab pager relies on a patch to react-native-tab-view (patches/,
// ADR 0018, issues #158 and #160). patch-package applies it on every install; this test
// fails if an upgrade or a skipped postinstall left the library unpatched.
const adapterFiles = [
    'node_modules/react-native-tab-view/lib/module/PanResponderAdapter.js',
    'node_modules/react-native-tab-view/src/PanResponderAdapter.tsx',
];

describe('react-native-tab-view pager patch', () => {
    it.each(adapterFiles)('is applied to %s', file => {
        const source = readFileSync(join(__dirname, '..', '..', file), 'utf8');
        // A swipe that starts while a page settles reports that page first.
        expect(source).toContain('onIndexChangeRef.current(settlingIndex)');
        // The drag bounds use the pager's own index.
        expect(source).toContain('currentIndexRef.current >= routes.length - 1');
        // The value restarts from zero once the offset holds the position.
        expect(source).toMatch(/panX\.setOffset\(panX\._value\);\s*\/\/[^\n]*\n[^\n]*\n\s*panX\.setValue\(0\);/);
        // A swipe turns the page by distance or by a flick over the last moves (#160).
        expect(source).toContain('const TURN_DISTANCE_SHARE = 0.3;');
        expect(source).toContain('!flickedBack && (swipedFar || flickedForward)');
    });

    it.each([
        'node_modules/react-native-tab-view/lib/module/TabView.js',
        'node_modules/react-native-tab-view/src/TabView.tsx',
    ])('is applied to %s', file => {
        const source = readFileSync(join(__dirname, '..', '..', file), 'utf8');
        // A covered pager measures 0 and keeps its pages all the same (#396).
        expect(source).toContain('if (width === 0) return;');
    });
});
