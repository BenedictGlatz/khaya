/**
 * Custom Logger for fit-fuel-mobile
 *
 * Provides structured, leveled logging with module tagging and timestamps.
 * Usage:
 *   import { createLogger } from '@core/logger';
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
} as const);

/** A numeric log level; see {@link LogLevel}. */
export type LogLevelValue = (typeof LogLevel)[keyof typeof LogLevel];

/** The levels that actually print something. */
type PrintingLevel = Exclude<LogLevelValue, typeof LogLevel.SILENT>;

type ConsoleMethod = 'debug' | 'info' | 'warn' | 'error';

/** Writes one message at one level, with any extra values appended as-is. */
export type LogMethod = (message: string, ...args: unknown[]) => void;

/** A logger scoped to one module, as returned by {@link createLogger}. */
export interface Logger {
    debug: LogMethod;
    info: LogMethod;
    warn: LogMethod;
    error: LogMethod;
}

const LEVEL_LABELS: Record<PrintingLevel, string> = {
    [LogLevel.DEBUG]: 'DEBUG',
    [LogLevel.INFO]: 'INFO',
    [LogLevel.WARN]: 'WARN',
    [LogLevel.ERROR]: 'ERROR',
};

const LEVEL_METHODS: Record<PrintingLevel, ConsoleMethod> = {
    [LogLevel.DEBUG]: 'debug',
    [LogLevel.INFO]: 'info',
    [LogLevel.WARN]: 'warn',
    [LogLevel.ERROR]: 'error',
};

// Global configuration
let globalLevel: LogLevelValue = typeof __DEV__ !== 'undefined' && __DEV__
    ? LogLevel.DEBUG
    : LogLevel.WARN;
let globalEnabled = true;

/**
 * Set the minimum log level globally.
 * Messages below this level will be suppressed.
 * @param level - One of LogLevel.DEBUG, INFO, WARN, ERROR, SILENT; anything else is ignored
 */
export function setGlobalLevel(level: number): void {
    if (level < LogLevel.DEBUG || level > LogLevel.SILENT) {
        return;
    }
    globalLevel = level as LogLevelValue;
}

/**
 * Enable or disable all logging globally.
 * @param enabled - Whether logging is enabled
 */
export function setEnabled(enabled: boolean): void {
    globalEnabled = !!enabled;
}

/**
 * Get the current global log level.
 * @returns The current global log level
 */
export function getGlobalLevel(): LogLevelValue {
    return globalLevel;
}

function formatMessage(level: PrintingLevel, moduleName: string, message: string): string {
    const timestamp = new Date().toISOString();
    const label = LEVEL_LABELS[level];
    return `[${timestamp}] [${label}] [${moduleName}] ${message}`;
}

/**
 * Create a logger instance scoped to a specific module.
 * @param moduleName - Name of the module (e.g. 'DatabaseNative', 'App')
 * @returns Logger instance with level methods
 */
export function createLogger(moduleName: string): Logger {
    function log(level: PrintingLevel, message: string, ...args: unknown[]): void {
        if (!globalEnabled || level < globalLevel) {
            return;
        }

        const formatted = formatMessage(level, moduleName, message);
        const method = LEVEL_METHODS[level];

        // The logger is the one place allowed to write to the console; everything else goes through it.
        /* eslint-disable no-console */
        if (args.length > 0) {
            console[method](formatted, ...args);
        } else {
            console[method](formatted);
        }
        /* eslint-enable no-console */
    }

    return {
        debug: (message, ...args) => log(LogLevel.DEBUG, message, ...args),
        info: (message, ...args) => log(LogLevel.INFO, message, ...args),
        warn: (message, ...args) => log(LogLevel.WARN, message, ...args),
        error: (message, ...args) => log(LogLevel.ERROR, message, ...args),
    };
}
