// When the user is asked before the AI replaces or deletes something (#559).
import type { ToolUse } from '@core/ai';
import { getMealPlanForDate } from '@core/storage';

// Planning a week replaces a meal in every slot: one yes holds for the whole answer. What deletes is asked each time.
const ASKED_ONCE: ReadonlySet<string> = new Set(['set_meal', 'tune_meal']);

/**
 * Asks for the changes of one turn.
 * @param ask - Shows the question and waits for the answer
 * @returns The function a turn asks with
 */
export const createConsent = (ask: (use: ToolUse) => Promise<boolean>): ((use: ToolUse) => Promise<boolean>) => {
    const agreed = new Set<string>();
    return async use => {
        const { tool: { name }, args } = use;
        if (agreed.has(name)) return true;
        if (name === 'set_meal' && typeof args.date === 'string' && typeof args.slot === 'string') {
            // Nothing is lost where nothing was planned.
            const day = await getMealPlanForDate(args.date);
            if ((day[args.slot] ?? []).length === 0) return true;
        }
        const isAgreed = await ask(use);
        if (isAgreed && ASKED_ONCE.has(name)) agreed.add(name);
        return isAgreed;
    };
};
