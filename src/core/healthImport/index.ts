// Metro picks healthImport.web.ts on web and healthImport.ts everywhere else.
export { importHealthWeights, createImportKey, SHORTCUT_WEIGHT_PATH } from './healthImport';
export type { ImportKeyResult } from './healthImport';
export { weighInsToSave } from './weighInsToSave';
export type { ImportedWeight } from './weighInsToSave';
