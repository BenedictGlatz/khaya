/**
 * Who is calling: checks the token Cloudflare Access adds to every request
 * that passed the login (`Cf-Access-Jwt-Assertion`) and reads the e-mail
 * address from it (ADR 0013, point 4).
 *
 * The token is a JSON Web Token signed with RS256. It counts only if its
 * signature matches one of the team's public keys, it was issued for the
 * Fit Fuel application (audience) by the team (issuer), and it has not expired.
 */
import { base64UrlToBytes } from './base64url';
import type { ServerEnv } from './env';

/** One public key as the team's certs endpoint lists it. */
export interface AccessKey extends JsonWebKey {
    kid?: string;
}

/** Fetches the team's public keys; replaced in tests. */
export type KeyFetcher = (teamDomain: string) => Promise<AccessKey[]>;

interface TokenHeader {
    alg?: string;
    kid?: string;
}

interface TokenPayload {
    aud?: string | string[];
    iss?: string;
    exp?: number;
    email?: string;
}

// The keys change rarely; one fetch an hour per function instance is plenty.
const KEY_CACHE_MS = 60 * 60 * 1000;
let cachedKeys: { teamDomain: string; keys: AccessKey[]; fetchedAt: number } | null = null;

const fetchTeamKeys: KeyFetcher = async teamDomain => {
    const now = Date.now();
    if (cachedKeys && cachedKeys.teamDomain === teamDomain && now - cachedKeys.fetchedAt < KEY_CACHE_MS) {
        return cachedKeys.keys;
    }
    const response = await fetch(`https://${teamDomain}/cdn-cgi/access/certs`);
    const body: { keys?: AccessKey[] } = await response.json();
    const keys = body.keys ?? [];
    cachedKeys = { teamDomain, keys, fetchedAt: now };
    return keys;
};

const decodeJson = <T>(part: string): T | null => {
    try {
        return JSON.parse(new TextDecoder().decode(base64UrlToBytes(part))) as T;
    } catch {
        return null;
    }
};

/**
 * Checks an Access token and returns the e-mail address it was issued to.
 * @param token - The value of the `Cf-Access-Jwt-Assertion` header
 * @param teamDomain - The Access team's domain
 * @param audience - The AUD tag of the Fit Fuel application
 * @param nowSeconds - The current time, in seconds since 1970
 * @param fetchKeys - Where the team's public keys come from
 * @returns The e-mail address, lower-cased, or null when the token does not count
 */
export const verifyAccessToken = async (
    token: string,
    teamDomain: string,
    audience: string,
    nowSeconds: number,
    fetchKeys: KeyFetcher = fetchTeamKeys,
): Promise<string | null> => {
    const [headerPart, payloadPart, signaturePart] = token.split('.');
    if (!headerPart || !payloadPart || !signaturePart) return null;

    const header = decodeJson<TokenHeader>(headerPart);
    const payload = decodeJson<TokenPayload>(payloadPart);
    if (!header || !payload || header.alg !== 'RS256') return null;

    // Claims first: cheap, and no reason to check a signature on an expired token.
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!audiences.includes(audience)) return null;
    if (payload.iss !== `https://${teamDomain}`) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds) return null;
    if (typeof payload.email !== 'string' || payload.email === '') return null;

    const keys = await fetchKeys(teamDomain);
    const jwk = keys.find(key => key.kid === header.kid);
    if (!jwk) return null;

    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const publicKey = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
    const signedText = new TextEncoder().encode(`${headerPart}.${payloadPart}`);
    const valid = await crypto.subtle.verify(algorithm, publicKey, base64UrlToBytes(signaturePart), signedText);
    return valid ? payload.email.toLowerCase() : null;
};

/**
 * The signed-in user of a request that came through the Access login.
 * @param request - The incoming request
 * @param env - The function's environment, for the team domain and audience
 * @param fetchKeys - Where the team's public keys come from; the real endpoint by default
 * @returns The user's e-mail address, or null without a valid Access token
 */
export const accessUser = async (
    request: Request,
    env: ServerEnv,
    fetchKeys?: KeyFetcher,
): Promise<string | null> => {
    const token = request.headers.get('Cf-Access-Jwt-Assertion');
    if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
    return verifyAccessToken(token, env.ACCESS_TEAM_DOMAIN, env.ACCESS_AUD, Math.floor(Date.now() / 1000), fetchKeys);
};
