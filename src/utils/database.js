/**
 * Database module - Platform-specific exports
 * 
 * This module re-exports from the appropriate platform-specific file:
 * - database.native.js for iOS/Android (uses SQLite)
 * - database.web.js for web (uses AsyncStorage)
 * 
 * Metro bundler automatically selects the correct file based on platform.
 */

// This file serves as the default export point
// Metro will resolve to database.native.js or database.web.js automatically
export * from './database.native';
