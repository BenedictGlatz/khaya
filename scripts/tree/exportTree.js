/**
 * Takes the tree out of its approved prototype and writes what the app needs of it (ADR 0075):
 *
 *   src/features/tree/data/<seed>.generated.json         the shapes and numbers of its nine stages
 *   src/features/tree/data/<seed>Tree.generated.ts       both together, for the app to load at once
 *   src/features/tree/pictures/<seed>/*.webp             the pictures themselves
 *
 *   node scripts/tree/exportTree.js <folder with the prototype's index.html and bilder/>
 *
 * The prototype and the drawing programs behind it are German and work with short names; everything
 * is translated here, so the app never sees them. Run it again only when the drawings change.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const source = process.argv[2];
if (!source || !fs.existsSync(path.join(source, 'index.html'))) {
    console.error('Usage: node scripts/tree/exportTree.js <folder with index.html and bilder/>');
    process.exit(1);
}

const TREE_FOLDER = path.join(__dirname, '..', '..', 'src', 'features', 'tree');
const SEEDS = { moon: 'm', curl: 'k', lantern: 't' };
const STAGES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// The layers of a stage, from back to front. The first three are small SVG drawings, the rest pictures.
const DRAWINGS = { l: 'sky', a: 'halo', o: 'moon' };
const PICTURES = { h: 'farCrowns', r: 'farTrees', b: 'land', p: 'tree', v: 'clouds', f: 'craft', s: 'glow' };

// What a colour is for. The colours themselves are in engine/palette.ts.
const TONES = {
    s: 'wood', s2: 'woodLight', s3: 'woodDark', k: 'crown', h: 'crownLight', m: 'crownMid', k2: 'crownDark', kd: 'crownDark', c: 'crownTop',
    b: 'leaf', b2: 'calyx', r: 'shade', u: 'thread', la: 'light', gl: 'glow', st: 'star', hb: 'behind', au: 'eye',
    ls: 'leftWood', lk: 'leftCrown', lh: 'leftCrownLight', rs: 'rightWood', rk: 'rightCrown', rh: 'rightCrownLight',
    hs: 'backWood', hk: 'backCrown', hh: 'backCrownLight', hc: 'backCrownTop', zs: 'sideWood', zk: 'sideCrown', zh: 'sideCrownLight', zc: 'sideCrownTop',
};
// "mo" is the moon of one tree and moss on another.
const tone = (seed, name) => {
    const translated = name === 'mo' ? (seed === 'moon' ? 'moon' : 'moss') : TONES[name];
    if (!translated) throw new Error(`No name for the tone "${name}"`);
    return translated;
};

const NAMES = {
    al: 'armL', ar: 'armR', arm2: 'arm2', ast: 'branch', auge: 'eye', band: 'strand', band1: 'band1', band2: 'band2', dach: 'roof', fuge: 'seam', fuss: 'foot',
    glut: 'glow', herz: 'heart', hinten: 'behind', kante: 'edge', kelch: 'calyx', kern: 'core', licht: 'light', links: 'left', rechts: 'right', mond: 'moon',
    kranz: 'crown', lkranz: 'leftCrown', rkranz: 'rightCrown', lk: 'crownArc', lh: 'crownArcLight', lm: 'crownArcMid', lc: 'crownArcTop',
    lappen_o: 'lobeT', lappen_ol: 'lobeTL', lappen_or: 'lobeTR', lappen_u: 'lobeB', lappen_ul: 'lobeBL', lappen_ur: 'lobeBR',
    schale: 'husk', schale_l: 'huskL', schale_o: 'huskT', schale_r: 'huskR', schale_u: 'huskB', oben: 'top', wand: 'wall', netz1: 'web1', netz2: 'web2',
    riss: 'crack', riss9: 'crack9', spalt1: 'gap1', spalt2: 'gap2', spalt9: 'gap9', sonne: 'sun', stamm: 'trunk', steg: 'bridge', stern: 'star', stiel: 'stem', stiel2: 'stem2',
    zipfel_l: 'tipL', zipfel_r: 'tipR', zug2: 'strand2', zweig: 'twig', zweig_l: 'twigL', zweig_r: 'twigR', blatt_l: 'leafL', blatt_r: 'leafR',
    wl: 'rootL', wl2: 'rootL2', wl3: 'rootL3', wl4: 'rootL4', wm: 'rootM', wm2: 'rootM2', wm3: 'rootM3', wr: 'rootR', wr2: 'rootR2', wr3: 'rootR3', wrk: 'rootShort', rk: 'rootBack',
    moosl: 'mossL', moosr: 'mossR', h2: 'back2', l: 'left', l2: 'left2', o: 'top', o2: 'top2', ol: 'topLeft', or: 'topRight', r: 'right', sl: 'starL', sr: 'starR',
};
// Numbered names: w3 -> root3.
const NUMBERED = { w: 'root', blatt: 'leaf', bo: 'rootArc', faden: 'thread', lat: 'lantern', mo: 'moon', l: 'starL', r: 'starR', s: 'star' };
const translate = (name) => {
    if (name === null || name === '') return name;
    if (NAMES[name]) return NAMES[name];
    const [, word, number] = /^([a-z]+)(\d+)$/.exec(name) || [];
    if (!NUMBERED[word]) throw new Error(`No name for "${name}"`);
    return NUMBERED[word] + number;
};
const translateKeys = (seed, record, change) => {
    const result = {};
    for (const [name, value] of Object.entries(record || {})) {
        const key = translate(name);
        if (result[key]) throw new Error(`Two parts called "${key}"`);
        result[key] = change(value);
    }
    return result;
};

// The prototype holds its data as constants of one script: run just those and read them.
const page = fs.readFileSync(path.join(source, 'index.html'), 'utf8');
const constant = (name) => {
    const start = page.indexOf(`const ${name} = `);
    const end = page.indexOf(';\n', start);
    return vm.runInNewContext(`(${page.slice(start + `const ${name} = `.length, end)})`);
};
const geometry = constant('STUFENBILD');
const morphs = constant('VERWANDLUNG');
const skeletons = constant('GERUEST');
const crops = constant('KASTEN');
const wholes = constant('JUNG');

const stageData = (seed, key, stage) => {
    const from = geometry[key];
    const boxes = {};
    for (const [letter, name] of Object.entries({ ...DRAWINGS, ...PICTURES })) if (from[letter]) boxes[name] = from[letter];
    const drawings = {};
    for (const [letter, name] of Object.entries(DRAWINGS)) {
        if (from[letter]) drawings[name] = fs.readFileSync(path.join(source, 'bilder', `${key}${letter}.svg`), 'utf8').trim();
    }
    const whole = wholes[key];
    return {
        boxes, drawings, originX: from.ox, width: from.B, foot: from.fuss, lights: from.licht, crownAt: from.krone, extent: from.rand,
        grid: from.feld, reach: from.weg, distance: from.abstand,
        crop: crops[SEEDS[seed]][stage - 1],
        // Shown whole: its edges, the share of the screen's width and height it may take, and how far down it stands.
        ...(whole ? { whole: { edges: whole.slice(0, 4), share: whole.slice(4, 6), down: whole[7] || 0.4 } } : {}),
    };
};

const skeletonData = (seed, from) => ({
    limbs: translateKeys(seed, from.g, ([parent, at, color, points, knees]) => [translate(parent), at, tone(seed, color), points, knees]),
    clumps: from.b.map(([name, parent, at, color, light, x, y, r, outlines, lights, patches]) => [
        translate(name), translate(parent), at, tone(seed, color), tone(seed, light), x, y, r, outlines, lights, (patches || []).map(([patchTone, paths]) => [tone(seed, patchTone), paths]),
    ]),
    things: from.d.map(([name, parent, at, color, x, y, r, outlines]) => [translate(name), translate(parent), at, tone(seed, color), x, y, r, outlines]),
    wedges: from.z.map(([parent, at, color, outline]) => [translate(parent), at, tone(seed, color), outline]),
    crowns: translateKeys(seed, from.k, ([limb, start]) => [translate(limb), start]),
    shapesBefore: translateKeys(seed, from.v, ([color, points]) => [tone(seed, color), points]),
    shapesAfter: translateKeys(seed, from.f, ([color, points, isBand]) => [tone(seed, color), points, isBand ? 1 : 0]),
});

// One line per stage, so that a changed stage is one changed line.
const lines = (record) => `{\n${Object.entries(record).map(([key, value]) => `${JSON.stringify(key)}: ${JSON.stringify(value)}`).join(',\n')}\n}`;

for (const [seed, letter] of Object.entries(SEEDS)) {
    const stages = {};
    const skeleton = {};
    const morph = {};
    const pictureFolder = path.join(TREE_FOLDER, 'pictures', seed);
    fs.rmSync(pictureFolder, { recursive: true, force: true });
    fs.mkdirSync(pictureFolder, { recursive: true });
    fs.mkdirSync(path.join(TREE_FOLDER, 'data'), { recursive: true });
    const requires = [];
    for (const stage of STAGES) {
        const key = `${letter}${stage}`;
        stages[stage] = stageData(seed, key, stage);
        if (skeletons[key]) skeleton[stage] = skeletonData(seed, skeletons[key]);
        if (morphs[key]) morph[stage] = morphs[key].map(([color, before, after]) => [tone(seed, color), before, after]);
        const ofStage = [];
        for (const [layer, name] of Object.entries(PICTURES)) {
            if (!geometry[key][layer]) continue;
            fs.copyFileSync(path.join(source, 'bilder', `${key}${layer}.webp`), path.join(pictureFolder, `${stage}-${name}.webp`));
            ofStage.push(`${name}: require('../pictures/${seed}/${stage}-${name}.webp')`);
        }
        requires.push(`    ${stage}: { ${ofStage.join(', ')} },`);
    }
    fs.writeFileSync(path.join(TREE_FOLDER, 'data', `${seed}.generated.json`),
        `{\n"stages": ${lines(stages)},\n"skeletons": ${lines(skeleton)},\n"morphs": ${lines(morph)}\n}\n`);
    fs.writeFileSync(path.join(TREE_FOLDER, 'data', `${seed}Tree.generated.ts`), [
        '// Generated by scripts/tree/exportTree.js, do not edit.',
        `import shapes from './${seed}.generated.json';`,
        "import type { StagePictures, TreeData } from './treeData.types';",
        '',
        '/** The shapes and numbers of each stage. */',
        'export const data = shapes as unknown as TreeData;',
        '',
        '/* eslint-disable @typescript-eslint/no-require-imports -- Metro bundles pictures only through require. */',
        '/** The pictures of each stage, by layer. */',
        'export const pictures: Record<number, StagePictures> = {',
        ...requires,
        '};',
        '',
    ].join('\n'));
}
