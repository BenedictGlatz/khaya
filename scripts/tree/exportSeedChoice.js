/**
 * Takes the drawings of the seed choice out of its approved preview (ADR 0080) and writes
 *
 *   src/features/tree/data/seedChoice.generated.json   the closed sack, the seeds, and the three trees as silhouettes
 *   src/features/tree/data/openSack.generated.json     the opened sack alone, the one part that can be exchanged
 *
 *   node scripts/tree/exportSeedChoice.js <page of the preview> <folder with its pictures>
 *
 * The page is the preview with one of the drafts of the opened sack in it. Another draft: run it with that page.
 */
const fs = require('fs');
const path = require('path');

const [, , pageFile, pictureFolder] = process.argv;
if (!pageFile || !pictureFolder) {
    console.error('Usage: node scripts/tree/exportSeedChoice.js <page of the preview> <folder with its pictures>');
    process.exit(1);
}
const DATA_FOLDER = path.join(__dirname, '..', '..', 'src', 'features', 'tree', 'data');
const SEEDS = { moon: 'm', curl: 'k', lantern: 't' };
const page = fs.readFileSync(pageFile, 'utf8');

const between = (start, end, from = 0) => {
    const at = page.indexOf(start, from);
    if (at < 0) throw new Error(`Not in the page: ${start}`);
    return page.slice(at + start.length, page.indexOf(end, at + start.length));
};
const svg = (viewBox, content) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${content.trim().replace(/\n/g, '')}</svg>`;
const SACK_BOX = '0 0 300 330';

// The closed sack: cloth, the three lights that breathe each in its own time, and what lies over them.
const closed = between('<svg class="zu" viewBox="0 0 300 330" aria-hidden="true">', '</svg>');
const lights = [...closed.matchAll(/<g class="schein">(.*?)<\/g>/gs)];
const last = lights[lights.length - 1];
const closedSack = {
    cloth: svg(SACK_BOX, closed.slice(0, lights[0].index)),
    lights: lights.map(([, light]) => svg(SACK_BOX, light)),
    cord: svg(SACK_BOX, closed.slice(last.index + last[0].length)),
};

// The opened sack in both postures, freshly opened and slumped. Its light breathes, so it is a layer of its own.
const openLayers = (name) => {
    const drawing = between(`${name} = \``, '`');
    const light = drawing.indexOf('<g class="glut">');
    const lightEnd = drawing.indexOf('</g>', light) + '</g>'.length;
    const rim = drawing.lastIndexOf('<path');
    const clip = /<clipPath id="(oe\w*)">.*?<\/clipPath>/s.exec(drawing);
    if (light < 0 || !clip || !drawing.slice(rim).includes('class="glut"')) throw new Error('The opened sack is built differently');
    // The group around the light only clips it to the opening: close it before the light, and clip the light by itself.
    const bodyStart = drawing.indexOf('</g>', lightEnd) + '</g>'.length;
    return [
        `${drawing.slice(0, light)}</g>`,
        `${clip[0].replace(clip[1], 'sack-light')}<g clip-path="url(#sack-light)">${drawing.slice(light, lightEnd)}</g>`,
        drawing.slice(bodyStart, rim),
        drawing.slice(rim),
    ].map((layer) => svg(SACK_BOX, layer.replace(/ class="glut"/g, '')));
};
const fresh = openLayers('SACK0');
const slumped = openLayers('SACK1');
const shape = (layer) => layer.replace(/\d+(\.\d+)?/g, '#');
fresh.forEach((layer, index) => {
    if (shape(layer) !== shape(slumped[index])) throw new Error('The two postures do not have the same shapes');
});

const picture = (name) => fs.readFileSync(path.join(pictureFolder, `${name}.svg`), 'utf8').trim().replace(/\n/g, '');
const seeds = {};
for (const [seed, letter] of Object.entries(SEEDS)) {
    const silhouette = /<svg class="riss" data-k="(\w)" viewBox="([^"]+)"[^>]*>(.*?)<\/svg>/gs;
    const own = [...page.matchAll(silhouette)].find(([, name]) => name === letter);
    seeds[seed] = {
        /** On its rings of light, as it comes out of the sack; on its plate, in its world; and bare, as it falls. */
        shining: picture(`licht-${letter}`), onPlate: picture(`szene-${letter}`), bare: picture(`saat-${letter}`),
        silhouette: svg(own[2], own[3]),
    };
}

const write = (name, data) => fs.writeFileSync(path.join(DATA_FOLDER, name), `${JSON.stringify(data, null, 1)}\n`);
write('seedChoice.generated.json', { closedSack, seeds });
write('openSack.generated.json', { fresh, slumped });
