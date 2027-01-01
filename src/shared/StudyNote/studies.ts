/** A publication a study note rests on. */
export interface StudySource {
    /** Authors and year, the same in every language. */
    name: string;
    url: string;
}

// Only about people who train already.
const BAZ_VALLE = { name: 'Baz-Valle et al. 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/35291645/', trainedOnly: true } as const;
// A coach's advice from studies and experience, not a study of its own.
const NIPPARD = { name: 'Jeff Nippard 2024', url: 'https://jeffnippard.com/blogs/news/how-many-sets-do-you-need', trainedOnly: false } as const;
const BICKEL: StudySource = { name: 'Bickel et al. 2011', url: 'https://pubmed.ncbi.nlm.nih.gov/21131862/' };
const MORTON: StudySource = { name: 'Morton et al. 2018', url: 'https://pubmed.ncbi.nlm.nih.gov/28698222/' };
const HELMS: StudySource = { name: 'Helms et al. 2014', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492/' };
const IRAKI: StudySource = { name: 'Iraki et al. 2019', url: 'https://pubmed.ncbi.nlm.nih.gov/31247944/' };
const HALL: StudySource = { name: 'Hall 2008', url: 'https://pubmed.ncbi.nlm.nih.gov/17848938/' };
const FAO: StudySource = { name: 'FAO/WHO/UNU 2004', url: 'https://www.fao.org/4/Y5686e/y5686e07.htm' };
// The share of drinks is worked out from its table: 1410 of 2600 ml a day from 25 to 50 years, so 19 of the 35 ml per kg.
const DGE_WATER: StudySource = { name: 'DGE', url: 'https://www.dge.de/wissenschaft/referenzwerte/wasser/' };
const MCGILL: StudySource = { name: 'McGill University', url: 'https://www.mcgill.ca/oss/node/8942' };
const LAUKKANEN: StudySource = { name: 'Laukkanen et al. 2015', url: 'https://pubmed.ncbi.nlm.nih.gov/25705824/' };
const JOHNSON: StudySource = { name: 'Bryan Johnson, Blueprint', url: 'https://blueprint.bryanjohnson.com/blogs/news/sauna-protocol' };
const IGUCHI: StudySource = { name: 'Iguchi et al. 2012', url: 'https://pubmed.ncbi.nlm.nih.gov/22488284/' };
const BORACZYNSKI: StudySource = {
    name: 'Boraczyński et al. 2018',
    url: 'https://scielo.br/j/rbme/a/338DDxbrDj3tFhZ889DG7Lc/abstract/?lang=en',
};
const IOM: StudySource = { name: 'Institute of Medicine 2001', url: 'https://www.ncbi.nlm.nih.gov/books/NBK223808/' };
const PILL: StudySource = { name: 'Abernethy & Todd 1985', url: 'https://pubmed.ncbi.nlm.nih.gov/4029248/' };
const GARDINER: StudySource = { name: 'Gardiner et al. 2023', url: 'https://pubmed.ncbi.nlm.nih.gov/36870101/' };
// Coffee and tea: links seen in large groups, not trials. The first three point away from caffeine, the last one towards it.
const LOFTFIELD: StudySource = { name: 'Loftfield et al. 2018', url: 'https://pubmed.ncbi.nlm.nih.gov/29971434/' };
const INOUE_CHOI: StudySource = { name: 'Inoue-Choi et al. 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/36037472/' };
const DING: StudySource = { name: 'Ding et al. 2014', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3898757/' };
const ZHANG: StudySource = { name: 'Zhang et al. 2026', url: 'https://pubmed.ncbi.nlm.nih.gov/41661604/' };
// Steps: links seen in large groups. The last two only give the effort of walking and cycling that the conversion rests on (ADR 0072).
const DING_STEPS: StudySource = { name: 'Ding et al. 2025', url: 'https://doi.org/10.1016/S2468-2667(25)00164-1' };
const PALUCH: StudySource = { name: 'Paluch et al. 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/35247352/' };
const KELLY: StudySource = { name: 'Kelly et al. 2014', url: 'https://pubmed.ncbi.nlm.nih.gov/25344355/' };
const TUDOR_LOCKE: StudySource = { name: 'Tudor-Locke et al. 2011', url: 'https://doi.org/10.1186/1479-5868-8-79' };
const COMPENDIUM: StudySource = { name: 'Compendium 2024', url: 'https://pacompendium.com/bicycling/' };
// Sunscreen: a randomised trial, a recommendation, and a link seen in a large group of women.
const GREEN: StudySource = { name: 'Green et al. 2011', url: 'https://pubmed.ncbi.nlm.nih.gov/21135266/' };
const BFS: StudySource = { name: 'BfS 2025', url: 'https://idw-online.de/en/news848251' };
const LINDQVIST: StudySource = { name: 'Lindqvist et al. 2014', url: 'https://pubmed.ncbi.nlm.nih.gov/24697969/' };
// How regular the sleep is: a link seen in a large group.
const WINDRED: StudySource = { name: 'Windred et al. 2024', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10782501' };
// Light: a link seen in a large group. Air: a small trial in a sleep lab and an authority's guide values; nothing on how long people live.
const WINDRED_LIGHT: StudySource = { name: 'Windred et al. 2024', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11513964/' };
const FAN: StudySource = { name: 'Fan et al. 2023', url: 'https://backend.orbit.dtu.dk/ws/files/348932926/1-s2.0-S0360132323011459-main_1_.pdf' };
const UBA: StudySource = { name: 'Umweltbundesamt', url: 'https://www.umweltbundesamt.de/system/files/medien/4031/bilder/dateien/hygienische_leitwerte_0.pdf' };
// The heart: links seen in large groups, and trials of training.
const ZHANG_PULSE: StudySource = { name: 'Zhang et al. 2016', url: 'https://pubmed.ncbi.nlm.nih.gov/26598376/' };
const NAUMAN: StudySource = { name: 'Nauman et al. 2011', url: 'https://doi.org/10.1001/jama.2011.1732' };
const REIMERS: StudySource = { name: 'Reimers et al. 2018', url: 'https://pubmed.ncbi.nlm.nih.gov/30513777/' };
const LANG: StudySource = { name: 'Lang et al. 2024', url: 'https://pubmed.ncbi.nlm.nih.gov/38599681/' };
// Alcohol: a position paper, with its limits for a week.
const DGE_ALCOHOL: StudySource = { name: 'DGE 2024', url: 'https://www.dge.de/wissenschaft/stellungnahmen-und-positionspapiere/positionen/alcohol/' };
// Smoking: links seen in large groups.
const HACKSHAW: StudySource = { name: 'Hackshaw et al. 2018', url: 'https://pubmed.ncbi.nlm.nih.gov/29367388/' };
const CHO: StudySource = { name: 'Cho et al. 2024', url: 'https://doi.org/10.1056/EVIDoa2300272' };
const PEOS: StudySource = { name: 'Peos et al. 2021', url: 'https://pubmed.ncbi.nlm.nih.gov/33587549/' };
const SIEDLER: StudySource = { name: 'Siedler et al. 2023', url: 'https://pubmed.ncbi.nlm.nih.gov/37181269/' };
const SENNA: StudySource = { name: 'Senna et al. 2016', url: 'https://pubmed.ncbi.nlm.nih.gov/26907842/' };
const SINGER: StudySource = { name: 'Singer et al. 2024', url: 'https://pubmed.ncbi.nlm.nih.gov/39205815/' };
// Muscle thickness after eight weeks, in untrained men: more in the upper chest with the incline press alone.
const CHAVES: StudySource = { name: 'Chaves et al. 2020', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7449336' };
// Muscle activity, not growth: pulldowns and rows hit the lats alike, rows the middle traps most.
const LEHMAN: StudySource = { name: 'Lehman et al. 2004', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC449729' };
const CAMPBELL: StudySource = { name: 'Campbell et al. 2020', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7739314/' };

// Endurance and strength: the first three are links seen in large groups, whose certainty the second itself rates as very low; the
// others are trials with training, and the last is no study but the talk test the three efforts go by (ADR 0073).
const WHO_ACTIVITY: StudySource = { name: 'WHO 2020', url: 'https://www.who.int/europe/news-room/fact-sheets/detail/physical-activity' };
const MOMMA: StudySource = { name: 'Momma et al. 2022', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9209691' };
const COLEMAN: StudySource = { name: 'Coleman et al. 2022', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10064988' };
const SCHUMANN: StudySource = { name: 'Schumann et al. 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/34757594/' };
const LUNDBERG: StudySource = { name: 'Lundberg et al. 2022', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9474354' };
const MARKOV: StudySource = { name: 'Markov et al. 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/34878640/' };
const CDC: StudySource = { name: 'CDC', url: 'https://www.cdc.gov/physical-activity-basics/measuring/' };

// Sugar and fibre (ADR 0079): no studies but the figures the app compares with. The WHO's limit is for free sugars, which no label states.
const EU_LABELS: StudySource = { name: 'EU 1169/2011', url: 'https://www.legislation.gov.uk/eur/2011/1169/annex/XIII' };
const WHO_SUGARS: StudySource = { name: 'WHO 2015', url: 'https://www.ncbi.nlm.nih.gov/books/NBK285538/' };
const DGE_FIBRE: StudySource = { name: 'DGE 2021', url: 'https://www.dge.de/fileadmin/dok/gesunde-ernaehrung/faq/DGE-FAQ-Ballaststoffe-2021.pdf' };
const DGE_FIBRE_LIMIT: StudySource = { name: 'DGE 2026', url: 'https://www.dge.de/fileadmin/dok/wissenschaft/referenzwerte/Erratum_Referenzwerte_1_2026.pdf' };

// What has no card on Start, and why (#558). The first, second and fourth are links seen in groups of people, the third is about cells and
// mice. KIM is a review that finds no proof of a cause; the Utah study was read in a summary, the brushing one in its abstract.
const RIDER: StudySource = { name: 'Rider et al. 2016', url: 'https://pubmed.ncbi.nlm.nih.gov/27033442/' };
const BRUSHING: StudySource = { name: 'Meta-analysis 2024', url: 'https://pubmed.ncbi.nlm.nih.gov/38179951/' };
const KIM: StudySource = { name: 'Kim et al. 2024', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11612374/' };
const KATO: StudySource = { name: 'Kato et al. 2025', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12238350/' };
const RIETZ_LILJEDAHL: StudySource = { name: 'Rietz Liljedahl et al. 2025', url: 'https://link.springer.com/10.1007/s10654-025-01326-6' };
const MCCARTY: StudySource = { name: 'McCarty et al. 2025', url: 'https://epocrates.com/online/article/does-tattooing-increase-the-risk-of-melanoma' };

/**
 * What each study note rests on; its text is in StudyNote.i18n.ts under the same key. Only figures
 * read in the source itself or its abstract go into a text.
 */
export const STUDY_SOURCES = {
    protein: [MORTON, HELMS],
    phaseCalories: [IRAKI, HELMS],
    pace: [HELMS, HALL],
    energy: [FAO],
    refeed: [PEOS, SIEDLER, CAMPBELL],
    water: [DGE_WATER],
    sauna: [LAUKKANEN, IGUCHI, JOHNSON],
    saunaWater: [BORACZYNSKI, MCGILL, JOHNSON],
    caffeineHalfLife: [IOM, PILL],
    caffeineBedtime: [GARDINER],
    coffeeAndTea: [LOFTFIELD, INOUE_CHOI, DING, ZHANG],
    sugar: [EU_LABELS, WHO_SUGARS],
    fibre: [DGE_FIBRE, DGE_FIBRE_LIMIT],
    steps: [DING_STEPS, PALUCH, KELLY, TUDOR_LOCKE, COMPENDIUM],
    sunscreen: [GREEN, BFS, LINDQVIST],
    bedtime: [WINDRED],
    light: [WINDRED_LIGHT, FAN, UBA],
    heart: [ZHANG_PULSE, NAUMAN, REIMERS, LANG],
    alcohol: [DGE_ALCOHOL],
    smoking: [HACKSHAW, CHO],
    rest: [SENNA, SINGER],
    enduranceAndStrength: [WHO_ACTIVITY, MOMMA, COLEMAN],
    trainingBoth: [SCHUMANN, LUNDBERG],
    tiredMuscles: [MARKOV],
    effort: [CDC],
    withoutCard: [RIDER, BRUSHING, KIM, KATO, RIETZ_LILJEDAHL, MCCARTY],
    weeklySets: [NIPPARD, BAZ_VALLE],
    minimumSets: [BICKEL],
    minimumSetsAdvanced: [NIPPARD],
    chestTip: [CHAVES],
    backTip: [LEHMAN],
} as const satisfies Record<string, readonly StudySource[]>;

/** The settings studies have something to say about; the weekly sets name their source on the Training tab, without a note. */
export type StudyTopic = Exclude<keyof typeof STUDY_SOURCES, 'weeklySets' | 'minimumSets' | 'minimumSetsAdvanced' | 'chestTip' | 'backTip'>;
