/* eslint-disable no-console -- These tests spy on the console methods the logger writes to. */
// We need to define __DEV__ before importing logger
(globalThis as { __DEV__?: boolean }).__DEV__ = true;

import { createLogger, setGlobalLevel, setEnabled, getGlobalLevel, LogLevel } from './logger';
import type { Logger } from './logger';

describe('LogLevel constants', () => {
    it('defines correct numeric levels', () => {
        expect(LogLevel.DEBUG).toBe(0);
        expect(LogLevel.INFO).toBe(1);
        expect(LogLevel.WARN).toBe(2);
        expect(LogLevel.ERROR).toBe(3);
        expect(LogLevel.SILENT).toBe(4);
    });
});

describe('createLogger', () => {
    let logger: Logger;

    beforeEach(() => {
        setGlobalLevel(LogLevel.DEBUG);
        setEnabled(true);
        logger = createLogger('TestModule');
        jest.spyOn(console, 'debug').mockImplementation(() => {});
        jest.spyOn(console, 'info').mockImplementation(() => {});
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('creates a logger with debug, info, warn, error methods', () => {
        expect(typeof logger.debug).toBe('function');
        expect(typeof logger.info).toBe('function');
        expect(typeof logger.warn).toBe('function');
        expect(typeof logger.error).toBe('function');
    });

    it('logs info messages to console.info', () => {
        logger.info('hello');
        expect(console.info).toHaveBeenCalledTimes(1);
        const firstLine = jest.mocked(console.info).mock.calls[0]?.[0];
        expect(firstLine).toContain('[INFO]');
        expect(firstLine).toContain('[TestModule]');
        expect(firstLine).toContain('hello');
    });

    it('logs additional arguments', () => {
        logger.info('data', { key: 'value' });
        expect(console.info).toHaveBeenCalledWith(
            expect.stringContaining('data'),
            { key: 'value' },
        );
    });
});

describe('setGlobalLevel', () => {
    beforeEach(() => {
        setGlobalLevel(LogLevel.DEBUG);
        setEnabled(true);
        jest.spyOn(console, 'debug').mockImplementation(() => {});
        jest.spyOn(console, 'info').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('filters messages below the set level', () => {
        setGlobalLevel(LogLevel.WARN);
        const logger = createLogger('Test');
        logger.debug('should not appear');
        logger.info('should not appear either');
        expect(console.debug).not.toHaveBeenCalled();
        expect(console.info).not.toHaveBeenCalled();
    });

    it('ignores invalid levels', () => {
        setGlobalLevel(LogLevel.INFO);
        setGlobalLevel(-1);
        expect(getGlobalLevel()).toBe(LogLevel.INFO);
        setGlobalLevel(99);
        expect(getGlobalLevel()).toBe(LogLevel.INFO);
    });
});

describe('setEnabled', () => {
    beforeEach(() => {
        setGlobalLevel(LogLevel.DEBUG);
        setEnabled(true);
        jest.spyOn(console, 'info').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('disables all logging when set to false', () => {
        setEnabled(false);
        const logger = createLogger('Test');
        logger.info('should not appear');
        expect(console.info).not.toHaveBeenCalled();
    });

    it('re-enables logging when set to true', () => {
        setEnabled(false);
        setEnabled(true);
        const logger = createLogger('Test');
        logger.info('should appear');
        expect(console.info).toHaveBeenCalledTimes(1);
    });
});
