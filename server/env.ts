/**
 * What the Pages project hands every function: the D1 database and the two
 * values that identify the Access login. Each is optional until the owner has
 * set it up (docs/guides/web-hosting.md, section 5); the functions answer 503 then.
 */
export interface ServerEnv {
    /** The D1 database `fit-fuel`, bound as `DB` in wrangler.toml. */
    DB?: D1Database;
    /** The Access team's domain, e.g. `gentle-poetry-d066.cloudflareaccess.com`. */
    ACCESS_TEAM_DOMAIN?: string;
    /** The Application Audience (AUD) Tag of the Access application "Fit Fuel". */
    ACCESS_AUD?: string;
    /** The GitHub OAuth app Claude's connector signs in through (ADR 0017); a Pages secret. */
    GITHUB_CLIENT_ID?: string;
    /** That app's client secret; a Pages secret, never in the repository. */
    GITHUB_CLIENT_SECRET?: string;
}
