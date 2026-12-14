/**
 * Signed Access tokens for the server tests: a key pair made once per suite,
 * tokens signed with it, and a key fetcher that hands out its public half.
 */
import { bytesToBase64Url } from './base64url';
import type { AccessKey, KeyFetcher } from './accessAuth';

const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

/** What a suite needs to sign in requests. */
export interface TestSigner {
    /** Signs a token with these claims, under the given key id. */
    signToken: (claims: object, kid?: string) => Promise<string>;
    /** Hands out the public key, as the Access certs endpoint would. */
    keys: KeyFetcher;
}

const encode = (value: object): string => bytesToBase64Url(new TextEncoder().encode(JSON.stringify(value)));

/**
 * Makes a fresh key pair and the means to sign with it.
 * @returns The signer
 */
export const createTestSigner = async (): Promise<TestSigner> => {
    const pair = await crypto.subtle.generateKey(
        { ...algorithm, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) },
        true,
        ['sign', 'verify'],
    ) as CryptoKeyPair;
    const publicJwk: AccessKey = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey) as JsonWebKey), kid: 'key-1' };
    const signToken = async (claims: object, kid = 'key-1'): Promise<string> => {
        const unsigned = `${encode({ alg: 'RS256', kid })}.${encode(claims)}`;
        const signature = await crypto.subtle.sign(algorithm, pair.privateKey, new TextEncoder().encode(unsigned));
        return `${unsigned}.${bytesToBase64Url(new Uint8Array(signature))}`;
    };
    return { signToken, keys: async () => [publicJwk] };
};
