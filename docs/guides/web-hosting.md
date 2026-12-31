# Web hosting: the app in the browser, behind a login

> The app is called Khaya since #410. Its address and the entries at Cloudflare and GitHub keep the first name,
> Fit Fuel ([ADR 0039](../adr/0039-the-app-is-called-khaya.md)), so that is what this guide says too.

Why: [ADR 0011](../adr/0011-web-app-on-cloudflare-pages-behind-access.md). The web build is
published to **Cloudflare Pages** after every merge to `main` and opens at
`https://fit-fuel-mobile.pages.dev`. **Cloudflare Access** sits in front: only the owner gets in,
by logging in through GitHub (credentials in Bitwarden).

The steps below are done once, by the owner. Cloudflare's menu names change now and then; if one
is not where described, search the dashboard for it.

## 1. Deploy secrets

1. Cloudflare dashboard → profile icon → **My Profile → API Tokens → Create Token → Create Custom
   Token**.
   - Name: `GitHub Actions – Fit Fuel web`
   - Permissions: **Account · Cloudflare Pages · Edit**
   - Account resources: your account
   - **Continue to summary → Create Token**, copy the token (shown once; keep it in Bitwarden).
2. The **Account ID**: dashboard → **Workers & Pages**, shown on the right (or in the URL after
   `dash.cloudflare.com/`).
3. GitHub → repository → **Settings → Secrets and variables → Actions → New repository secret**,
   twice:
   - `CLOUDFLARE_API_TOKEN` = the token
   - `CLOUDFLARE_ACCOUNT_ID` = the account ID
4. GitHub → **Actions → Web deploy → Run workflow**. When it is green, the app is at
   `https://fit-fuel-mobile.pages.dev`. From now on every merge to `main` updates it.

## 2. Login with GitHub (Cloudflare Access)

1. Cloudflare dashboard → **Zero Trust**. On first use, pick a **team name** (e.g. `fitfuel-owner`;
   it becomes `https://<team>.cloudflareaccess.com`) and the **Free** plan (up to 50 users; it may
   ask for a payment method even for the free plan).
2. GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**:
   - Application name: `Fit Fuel Access`
   - Homepage URL: `https://<team>.cloudflareaccess.com`
   - Authorization callback URL: `https://<team>.cloudflareaccess.com/cdn-cgi/access/callback`
   - **Register application → Generate a new client secret**; keep client ID and secret in
     Bitwarden.
3. Zero Trust → **Settings → Authentication → Login methods → Add new → GitHub**: paste client ID
   and secret, **Save**, then **Test**: it should show your GitHub identity.
4. Zero Trust → **Access → Applications → Add an application → Self-hosted**:
   - Application name: `Fit Fuel`; session duration: **1 month** (log in rarely on the phone)
   - Domains: `fit-fuel-mobile.pages.dev`, and a second one `*.fit-fuel-mobile.pages.dev` (the
     per-deploy preview URLs)
   - Identity providers: only **GitHub**; switch on **Instant Auth** (skips the provider choice)
   - Policy: name `Owner`, action **Allow**, include **Emails** = the primary e-mail of your
     GitHub account
   - Save.
5. Check in a private browser window: `https://fit-fuel-mobile.pages.dev` must redirect to GitHub;
   after logging in (Bitwarden fills it in), the app opens.
6. Let the home-screen icon past the login. iOS fetches `/apple-touch-icon.png` without the
   login cookie; without this it gets the login page and draws a letter instead of the icon.
   Zero Trust → **Access → Applications → Add an application → Self-hosted**:
   - Application name: `Fit Fuel Icon`
   - Domain: `fit-fuel-mobile.pages.dev`, path `apple-touch-icon.png`
   - Policy: name `Public`, action **Bypass**, include **Everyone**
   - Save. Access applies the most specific path, so only this one file is public.
   Check: `curl -I https://fit-fuel-mobile.pages.dev/apple-touch-icon.png` answers `200`, while the
   site itself still answers `302`.

## 3. On the iPhone

1. Safari → `https://fit-fuel-mobile.pages.dev` → log in through GitHub (Bitwarden autofill or
   passkey).
2. Share button → **Add to Home Screen**, with **Open as Web App** on. It opens like an app from
   then on. iOS takes the icon only while adding: after an icon change, remove the home-screen app
   and add it again (its data goes with it, so export first).

## 4. Letting friends in

Each person gets their own data: today on their own device, from M4 in the cloud under their
e-mail address ([ADR 0013](../adr/0013-every-users-data-in-the-cloud-local-first.md)).

1. Zero Trust → **Access controls → Policies**: add a policy `Friends`, action **Allow**, include
   **Emails** = their addresses; attach it to the `Fit Fuel` application next to your own. (Adding
   them to your own policy works too, but a separate one shows at a glance who is in.)
2. Friends without GitHub: **Settings → Authentication → Login methods → Add new → One-time PIN**,
   then switch it on in the `Fit Fuel` application. The login page then offers GitHub or an e-mail
   code; with two methods, Instant Auth no longer skips the choice.
3. They open `https://fit-fuel-mobile.pages.dev`, sign in, and add it to their home screen.

Every merge reaches them on their next launch, bugs included.

## 5. The cloud database (M4)

Every user's data is kept in a Cloudflare **D1** database ([ADR 0013](../adr/0013-every-users-data-in-the-cloud-local-first.md)).
Free plan: 5 GB in total (500 MB per database), 5 million rows read and 100,000 rows written per
day; above that, queries fail until 00:00 UTC, stored data stays.

1. **Create the database.** Cloudflare dashboard → **Storage & databases → D1 SQL database →
   Create database**:
   - Name: `fit-fuel`
   - **Data location → Jurisdiction → European Union (EU).** This can only be chosen now, never
     changed later; it keeps the data in EU data centres.
   - **Create**, then copy the **Database ID** from the database's page. It is not a secret; it goes
     into `wrangler.toml` in the repository.
2. **Note the login's audience tag.** Zero Trust → **Access controls → Applications → Fit Fuel →**
   overview: copy the **Application Audience (AUD) Tag**. The sync function checks that every
   token was issued for exactly this application. Not a secret either; it goes into `wrangler.toml`.

The deploy token needs no D1 permission: the database is only named in `wrangler.toml`, and
Cloudflare connects it when the deploy lands (checked with the first deploy in #120).

Hand the Database ID and the AUD tag to whoever wires up the server (#98). The database tables are
created by the sync function itself on its first call.

## 6. Weight, steps and sleep from Apple Health

The scale app writes the weight to Apple Health; an iOS Shortcut sends it on to Fit Fuel
([ADR 0014](../adr/0014-weight-from-apple-health-through-a-shortcut.md)). Needs section 5 done.

1. **Let the Shortcut past the login** (once, owner). Zero Trust → **Access → Applications → Add an
   application → Self-hosted**:
   - Application name: `Fit Fuel Shortcut`
   - Domain: `fit-fuel-mobile.pages.dev`, path `api/shortcut`
   - Policy: name `Public`, action **Bypass**, include **Everyone**
   - Save. The endpoint itself refuses every request without a valid import key.
   Check: `curl -i -X POST https://fit-fuel-mobile.pages.dev/api/shortcut/weight` answers `401`
   (not `302`).
2. **Create the key** (each user). In the web app: **Settings → Cloud & Apple Health → Create
   key**. Keep the page open; the key is shown only now.
3. **Build the Shortcut** (each user, on the iPhone). Shortcuts app (English names, German in brackets):
   1. **+** → name it `Gewicht an Fit Fuel`.
   2. **Wait** (Warten) 5 seconds: some scale apps write to Health a few seconds late.
   3. **Find Health Samples** (Health-Samples suchen): type **Weight** (Gewicht), sort by **Start
      Date** (Startdatum), **Latest First** (Neueste zuerst), limit **1**.
   4. Optional, for a scale that measures body fat: a second **Find Health Samples**: type **Body
      Fat Percentage** (Körperfettanteil), sorted and limited as above.
   5. **Get Contents of URL** (Inhalte von URL abrufen): URL = the *Address for the weight* from Settings; method
      **POST**; header `Authorization` = `Bearer ` followed by the key (one space after Bearer);
      request body **JSON** with
      - `kg`, type **Number**: the variable *Health Samples*, property **Value** (Wert)
      - `date`, type **Text**: the variable *Health Samples*, property **Start Date** (Startdatum),
        date format **ISO 8601**
      - with step 4: `bodyFat`, type **Number**: the body fat samples' **Value**, and `bodyFatDate`,
        type **Text**: their **Start Date**, **ISO 8601**. The server keeps the body fat only when it
        was measured within 15 minutes of the weight, so an older value is not put on today's
        weigh-in. Either a percentage (18.5) or Health's fraction (0.185) is fine.
   6. Run it once by hand: it should end with `"stored":true` (or `false`, when that weigh-in is
      already there). Then open the dashboard: the weight is in the history, and its body fat on the weight page.
4. **Run it automatically.** Shortcuts → **Automation → + → App** → pick the scale app → only
   **Is Closed** (Wird geschlossen), not Is Opened → **Run Immediately** (Sofort ausführen) →
   the Shortcut from step 3. "Closed" includes leaving the app for the home screen or another app.

**The steps** ([ADR 0074](../adr/0074-steps-from-apple-health-the-higher-number-counts.md)) have a Shortcut of their own, with the
same key; the login is already open for them (step 1).

1. **+** → name it `Schritte an Khaya`.
2. **Find Health Samples** (Health-Samples suchen): type **Steps** (Schritte), **Start Date** (Startdatum) **is in the last 7 days**,
   **Group by** (Gruppieren nach) **Day** (Tag), no limit. Seven days, so that the steps after the last run of a day still arrive.
3. **Get Contents of URL** as above, but with the *Address for the steps*, and in the **JSON** body
   - `steps`, type **Text**: the variable *Health Samples*, property **Value** (Wert)
   - `date`, type **Text**: the variable *Health Samples*, property **Start Date**, date format **ISO 8601**
4. Run it once by hand: it should end with `"stored":true` and list the days with their totals; compare them with Health. The
   error `day-sent-twice` or `too-many-days` means that the samples are not grouped by day.
5. **Automation → + → App** → an app you open often → **Is Opened** (Wird geöffnet) → **Run Immediately**. Health is probably not
   readable while the iPhone is locked, so a fixed time at night is less reliable. *Still to be checked on an iPhone.*

**The sleep** ([ADR 0075](../adr/0075-sleep-typed-nights-before-apple-health.md)) has a third Shortcut, again with the same key.

1. Duplicate the one for the steps and name it `Schlaf an Khaya`.
2. **Find Health Samples**: type **Sleep** (Schlaf), **Start Date is in the last 7 days**, **no grouping**, no limit.
3. **Get Contents of URL**: the *Address for the sleep*, and in the **JSON** body, all of type **Text**
   - `start`: the variable *Health Samples*, property **Start Date**, date format **ISO 8601** with the time
   - `end`: the variable *Health Samples*, property **End Date** (Enddatum), in the same format
   - `kind`: the variable *Health Samples*, property **Value** (Wert), such as REM or In Bed
4. Run it once by hand: it should list the `nights` with `asleep`, `awake` and `minutes`; compare them with Health. An empty list
   means that Health has only time in bed. `start-invalid` shows a time without the hours or without its offset (`+01:00`).
5. Add it to the automation of the steps. *Still to be checked on an iPhone.*

A lost or leaked key: create a new one (step 2) and paste it into all Shortcuts; the old one stops
working at once.

## 7. Claude plans meals (M5)

Claude reaches the meal plans through `/api/mcp` ([ADR 0002](../adr/0002-claude-through-subscription-via-mcp.md)).
Claude's servers cannot pass the Access login, so Claude signs in through GitHub on its own:
Fit Fuel's small OAuth server, which lets in a GitHub account whose verified e-mail already has
synced data, so the Access policy (section 4) stays the only list of who may use Fit Fuel
([ADR 0017](../adr/0017-claude-signs-in-through-github-oauth.md)). Needs section 5 done.

1. **Create a GitHub OAuth app** (once, owner). GitHub → **Settings → Developer settings → OAuth
   Apps → New OAuth App**:
   - Application name: `Fit Fuel`
   - Homepage URL: `https://fit-fuel-mobile.pages.dev`
   - Redirect URI (older form: Authorization callback URL), exactly:
     `https://fit-fuel-mobile.pages.dev/api/mcp/callback`; no wildcard matching, no device flow.
     *Expire user access tokens* may stay on: the server uses the GitHub token only once, to read
     the verified e-mail, and gives Claude tokens of its own.
   - **Register application**, then **Generate a new client secret**. Keep both values in the
     password manager; they never go into the repository or a chat.
2. **Store them as Pages secrets** (once, owner). Cloudflare dashboard → **Workers & Pages →
   fit-fuel-mobile → Settings → Variables and Secrets → Add** (Production), type **Secret**:
   - `GITHUB_CLIENT_ID`: the app's Client ID
   - `GITHUB_CLIENT_SECRET`: the client secret
   They apply from the next deploy on: any merge to `main`, or GitHub → **Actions → Web deploy →
   Run workflow** (not Cloudflare's *Create deployment*, which uploads files by hand).
3. **Let Claude past the login** (once, owner). Zero Trust → **Access → Applications → Add an
   application → Self-hosted**, as for the Shortcut in section 6:
   - Application name: `Fit Fuel Claude`
   - Domain: `fit-fuel-mobile.pages.dev`, path `api/mcp`, and a second domain entry with path
     `.well-known`
   - Policy: name `Public`, action **Bypass**, include **Everyone**
   - Save. `/api/mcp` itself refuses every call without a valid Claude sign-in.
   Check: `curl -i -X POST https://fit-fuel-mobile.pages.dev/api/mcp` answers `401` with a
   `WWW-Authenticate` header (not `302`), and
   `curl https://fit-fuel-mobile.pages.dev/.well-known/oauth-authorization-server` shows JSON.
4. **Add the connector** (each user). Claude (web or app) → **Settings → Connectors → Add custom
   connector**: name `Fit Fuel`, URL `https://fit-fuel-mobile.pages.dev/api/mcp` → **Connect** →
   sign in with GitHub (the same account as for the web app) → allow. In the desktop app the
   connectors are under **Settings → Plugins → Connectors**; sign-in method *OAuth* and OAuth client
   *Automatic registration (DCR)* are detected by themselves, and no extra header is needed. Open the Fit Fuel web app
   once before, so the account has synced data. Then, for example: "Plan next week's dinners from
   my dishes, around 700 kcal each."

Removing a friend from the Access policy does not end their Claude sign-in: their synced data
still lets them in. Delete their data from D1 as well (`sync_records`, `sync_counters` and
`oauth_tokens` rows of their e-mail).

## Good to know

- **The app starts offline.** A service worker (`public/sw.js`) keeps the app on the device after
  the first online launch; online, every launch loads the newest deploy first. Only signing in
  again (once a month) needs a network.

- **The data lives in this browser, on this device**, not on Cloudflare (until sync, M4). Clearing
  Safari's website data deletes it. Use **Settings → Data & backup → Export Data** now and then; *Restore Data*
  brings it back. A backup from the web restores only on the web.
- iOS may delete website data of sites not opened for several weeks; using the app regularly, or
  having it on the home screen, avoids that.
- To lock the site again: Zero Trust → Access → Applications → Fit Fuel → policies.
