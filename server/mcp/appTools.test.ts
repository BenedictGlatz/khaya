/**
 * @jest-environment node
 */
// The tools for the AI chat in the app (#559): behind the login, and each in a group the chat knows.
import { TOOL_GROUPS, functionsFor, needsConsent } from '@core/ai/toolGroups';
import type { ToolGroup } from '@core/ai/toolGroups';
import { createTestSigner } from '../accessToken.test-helper';
import { sqliteD1 } from '../sqliteD1.test-helper';
import { handleAppToolsPost } from './appTools';
import { TOOLS } from './tools';

const TEAM = 'team.cloudflareaccess.com';
const env = { DB: sqliteD1(), ACCESS_AUD: 'aud', ACCESS_TEAM_DOMAIN: TEAM };
const BODY = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' });

describe('/api/tools', () => {
    it('lists the tools to who is signed in, and to nobody else', async () => {
        const signer = await createTestSigner();
        const token = await signer.signToken({ aud: ['aud'], iss: `https://${TEAM}`, exp: Math.floor(Date.now() / 1000) + 600, email: 'me@example.org' });
        const ask = (headers: Record<string, string>) => handleAppToolsPost(new Request('https://app.example/api/tools', { method: 'POST', headers, body: BODY }), env, signer.keys);
        const answer = await ask({ 'Content-Type': 'application/json', 'Cf-Access-Jwt-Assertion': token });
        expect(((await answer.json()) as { result: { tools: unknown[] } }).result.tools).toHaveLength(TOOLS.length);
        expect((await ask({ 'Content-Type': 'application/json' })).status).toBe(401);
        // What another website can make the browser send.
        expect((await ask({ 'Content-Type': 'text/plain', 'Cf-Access-Jwt-Assertion': token })).status).toBe(400);
    });
});

describe('the groups of the chat', () => {
    it('name only tools that exist', () => {
        const names = TOOLS.map(({ name }) => name);
        for (const { tools } of Object.values(TOOL_GROUPS)) expect(names).toEqual(expect.arrayContaining([...tools]));
    });

    it('keep the everyday tools small, and offer every tool once all are open', () => {
        const everyday = functionsFor(TOOLS, new Set());
        expect(everyday.map(({ function: { name } }) => name)).toEqual(expect.arrayContaining(['get_day', 'log_water', 'list_dishes', 'add_one_off_meal', 'check_meal', 'open_tools']));
        expect(JSON.stringify(everyday).length).toBeLessThan(JSON.stringify(functionsFor(TOOLS, new Set(['planning', 'food', 'training']))).length / 2);
        expect(functionsFor(TOOLS, new Set(Object.keys(TOOL_GROUPS) as ToolGroup[]))).toHaveLength(TOOLS.length);
    });

    it('ask before every tool that deletes or overwrites', () => {
        const asked = TOOLS.filter(needsConsent).map(({ name }) => name);
        expect(asked).toEqual(expect.arrayContaining(['clear_meal', 'delete_dishes', 'delete_day_entry', 'apply_preset', 'save_training_plan', 'update_dish']));
        expect(asked).not.toContain('log_water');
        expect(asked).not.toContain('get_day');
        // Nothing that deletes slips through by a wrong label.
        for (const { name } of TOOLS) if (/^(delete|clear)_/.test(name)) expect(asked).toContain(name);
    });
});
