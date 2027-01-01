/**
 * Takes the drawings of the seed choice out of its approved preview (ADR 0080) and writes
 *
 *   src/features/tree/data/seedChoice.generated.json   the seeds, and the three trees as silhouettes
 *   src/features/tree/data/sack.generated.json         the sack in its layers, tied and open
 *
 *   node scripts/tree/exportSeedChoice.js <page of the preview> <folder with its pictures>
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

// The sack from back to front: its inner side, the front wall, the band and the loop. The seeds rise between the
// first two. Each layer is there tied and open, with the same shapes, so everything in between can be drawn.
const list = between('const LAGEN = [', '].map(');
const drawings = [...list.matchAll(/`([^`]*)`/g)].map(([, drawing]) => svg(SACK_BOX, drawing.replace(/id="/g, 'id="sack-').replace(/url\(#/g, 'url(#sack-')));
if (drawings.length !== 8) throw new Error(`The sack has ${drawings.length / 2} layers instead of 4`);
const shape = (drawing) => drawing.replace(/-?\d+(\.\d+)?/g, '#');
const layers = [0, 1, 2, 3].map((index) => {
    const [tied, open] = drawings.slice(2 * index, 2 * index + 2);
    if (shape(tied) !== shape(open)) throw new Error(`Layer ${index} does not have the same shapes tied and open`);
    return { tied, open };
});
const shadow = /<ellipse cx="150" cy="309"[^>]*>/.exec(page.slice(page.indexOf('<button id="sack"')));
const lights = [...page.slice(page.indexOf('<div id="sackvorn"')).matchAll(/<g class="schein">(.*?)<\/g>/gs)].slice(0, 3);
if (!shadow || lights.length < 3) throw new Error('The sack is built differently');
const sack = {
    shadow: svg(SACK_BOX, shadow[0]), layers,
    /** The light of each seed on the belly, in the order the preview draws them. */
    lights: Object.fromEntries(Object.keys(SEEDS).map((seed, index) => [seed, svg(SACK_BOX, lights[index][1])])),
};

// The preview's curl tree has a bump at the lower right of its trunk. Between these two points its edge is one even bend instead.
const BUMP = /(Q-?[\d.]+ -?[\d.]+ 934\.6 1058\.7)[^C]*?( ?640\.1 690\.2)/;
const withoutBump = (drawing) => drawing.replace(BUMP, '$1C790.0 1027.0 640.1 880.0$2');
const picture = (name) => fs.readFileSync(path.join(pictureFolder, `${name}.svg`), 'utf8').trim().replace(/\n/g, '');
const seeds = {};
for (const [seed, letter] of Object.entries(SEEDS)) {
    const silhouette = /<svg class="riss" data-k="(\w)" viewBox="([^"]+)"[^>]*>(.*?)<\/svg>/gs;
    const own = [...page.matchAll(silhouette)].find(([, name]) => name === letter);
    seeds[seed] = {
        /** On its rings of light, as it comes out of the sack; on its plate, in its world; and bare, as it falls. */
        shining: picture(`licht-${letter}`), onPlate: picture(`szene-${letter}`), bare: picture(`saat-${letter}`),
        silhouette: withoutBump(svg(own[2], own[3])),
    };
}

const write = (name, data) => fs.writeFileSync(path.join(DATA_FOLDER, name), `${JSON.stringify(data, null, 1)}\n`);
write('seedChoice.generated.json', { seeds });
write('sack.generated.json', sack);
