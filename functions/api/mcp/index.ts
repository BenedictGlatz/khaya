import type { ServerEnv } from '../../../server/env';
import { handleMcpGet, handleMcpPost } from '../../../server/mcp/protocol';

/**
 * POST /api/mcp: one MCP (JSON-RPC) message from Claude; see server/mcp/protocol.ts.
 * @param context - The request and the environment Pages hands the function
 * @returns The response
 */
export const onRequestPost: PagesFunction<ServerEnv> = context => handleMcpPost(context.request, context.env);

/**
 * GET /api/mcp: refused, the server opens no stream; see server/mcp/protocol.ts.
 * @returns The response
 */
export const onRequestGet: PagesFunction<ServerEnv> = () => handleMcpGet();
