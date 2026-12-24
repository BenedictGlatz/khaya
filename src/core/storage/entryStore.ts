/**
 * Where the web backend and the sync keep their entries (a text by key). On the
 * web that is IndexedDB, in entryStore.web.ts (ADR 0056). This file is what Jest
 * loads, whose AsyncStorage is a mock in memory; the native app never uses it.
 */
export { default } from '@react-native-async-storage/async-storage';
