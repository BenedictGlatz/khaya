/**
 * Custom Logger for fit-fuel-mobile
 *
 * Provides structured, leveled logging with module tagging and timestamps.
 * Usage:
 *   import { createLogger } from '../utils/logger';
 *   const logger = createLogger('MyModule');
 *   logger.info('Server started', { port: 3000 });
 *
 * Output: [2026-03-15T10:30:00.000Z] [INFO] [MyModule] Server started { port: 3000 }
 */

export const LogLevel = Object.freeze({
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
    SILENT: 4,
});

const LEVEL_LABELS = {
    [LogLevel.DEBUG]: 'DEBUG',
    [LogLevel.INFO]: 'INFO',
    [LogLevel.WARN]: 'WARN',
    [LogLevel.ERROR]: 'ERROR',
};

const LEVEL_METHODS = {
    [LogLevel.DEBUG]: 'debug',
    [LogLevel.INFO]: 'info',
    [LogLevel.WARN]: 'warn',
    [LogLevel.ERROR]: 'error',
};

// Global configuration
let globalLevel = typeof __DEV__ !== 'undefined' && __DEV__
    ? LogLevel.DEBUG
    : LogLevel.WARN;
let globalEnabled = true;

/**
 * Set the minimum log level globally.
 * Messages below this level will be suppressed.
 * @param {number} level - One of LogLevel.DEBUG, INFO, WARN, ERROR, SILENT
 */
export function setGlobalLevel(level) {
    if (level < LogLevel.DEBUG || level > LogLevel.SILENT) {
        return;
    }
    globalLevel = level;
}

/**
 * Enable or disable all logging globally.
 * @param {boolean} enabled - Whether logging is enabled
 */
export function setEnabled(enabled) {
    globalEnabled = !!enabled;
}

/**
 * Get the current global log level.
 * @returns {number} The current global log level
 */
export function getGlobalLevel() {
    return globalLevel;
}

function formatMessage(level, moduleName, message) {
    const timestamp = new Date().toISOString();
    const label = LEVEL_LABELS[level];
    return `[${timestamp}] [${label}] [${moduleName}] ${message}`;
}

/**
 * Create a logger instance scoped to a specific module.
 * @param {string} moduleName - Name of the module (e.g. 'DatabaseNative', 'App')
 * @returns {{ debug: Function, info: Function, warn: Function, error: Function }} Logger instance with level methods
 */
export function createLogger(moduleName) {
    function log(level, message, ...args) {
        if (!globalEnabled || level < globalLevel) {
            return;
        }

        const formatted = formatMessage(level, moduleName, message);
        const method = LEVEL_METHODS[level] || 'log';

        if (args.length > 0) {
            console[method](formatted, ...args);
        } else {
            console[method](formatted);
        }
    }

    return {
        debug: (message, ...args) => log(LogLevel.DEBUG, message, ...args),
        info: (message, ...args) => log(LogLevel.INFO, message, ...args),
        warn: (message, ...args) => log(LogLevel.WARN, message, ...args),
        error: (message, ...args) => log(LogLevel.ERROR, message, ...args),
    };
}
