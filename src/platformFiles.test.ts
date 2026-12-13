/**
 * A web file (`name.web.ts`) must not import or re-export values from
 * `./name`: on the web, Metro resolves that to the web file itself, the module
 * imports itself, and the app crashes there (it blanked the settings screen).
 * Jest loads the native files, so no other test can see it. Type-only imports
 * are fine; they disappear from the bundle.
 */
import fs from 'fs';
import path from 'path';

const webFiles = (folder: string): string[] => {
    const found: string[] = [];
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
        const full = path.join(folder, entry.name);
        if (entry.isDirectory()) found.push(...webFiles(full));
        else if (/\.web\.tsx?$/.test(entry.name) && !entry.name.includes('.test.')) found.push(full);
    }
    return found;
};

describe('platform files', () => {
    const files = webFiles(__dirname);

    it('finds the web files', () => {
        expect(files.length).toBeGreaterThan(0);
    });

    it.each(files.map(file => [path.relative(__dirname, file), file]))('%s does not import itself', (_name, file) => {
        const baseName = path.basename(file).replace(/\.web\.tsx?$/, '');
        const source = fs.readFileSync(file, 'utf8');
        const selfImport = new RegExp(`^(import|export)(?!\\s+type\\b)[^;]*from\\s+'\\./${baseName}'`, 'm');
        expect(source).not.toMatch(selfImport);
    });
});
