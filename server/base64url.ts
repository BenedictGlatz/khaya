/** Base64url, the alphabet of JSON Web Tokens and of the import keys. */

/**
 * Decodes base64url text to bytes.
 * @param text - Base64url, with or without padding
 * @returns The bytes
 */
export const base64UrlToBytes = (text: string): Uint8Array<ArrayBuffer> => {
    const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) {
        bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
};

/**
 * Encodes bytes as base64url without padding.
 * @param bytes - The bytes
 * @returns The text
 */
export const bytesToBase64Url = (bytes: Uint8Array): string => {
    let binary = '';
    for (const byte of bytes) {
        binary += String.fromCharCode(byte);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
