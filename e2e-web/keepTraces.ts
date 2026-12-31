/**
 * Keeps what a failed local run left behind. Playwright empties its results folder when the next run
 * starts, and a rare failure is worth nothing without its trace (#427). So each failed test's files
 * are copied to a folder of their own, which only a person deletes. On GitHub the workflow keeps them.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

const KEPT_FOLDER = 'reports/web-e2e-failures';

/** Playwright reporter that copies the trace and screenshots of failed tests. */
export default class KeepTraces implements Reporter {
    /**
     * The results go to a folder, not to the terminal, so Playwright still prints its own summary.
     * @returns Always false
     */
    printsToStdio(): boolean {
        return false;
    }

    /**
     * Copies the files of a test that failed.
     * @param test - The test that ended
     * @param result - How it ended, with its files
     */
    onTestEnd(test: TestCase, result: TestResult): void {
        if (result.status === test.expectedStatus || result.status === 'skipped') return;
        const files = result.attachments.flatMap(attachment => attachment.path ?? []);
        if (files.length === 0) return;

        // Named by when, where and what, e.g. "2026-12-28T21-03-11-123Z iphone-webkit the-bar-highlights-…".
        const startedAt = result.startTime.toISOString().replace(/[:.]/g, '-');
        const project = test.parent.project()?.name ?? '';
        const title = test.title.replace(/[^\w]+/g, '-').slice(0, 60);
        const folder = join(KEPT_FOLDER, `${startedAt} ${project} ${title}`);
        mkdirSync(folder, { recursive: true });
        for (const file of files) copyFileSync(file, join(folder, basename(file)));
    }
}
