# Web hosting: the app in the browser, behind a login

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

## Good to know

- **The app starts offline.** A service worker (`public/sw.js`) keeps the app on the device after
  the first online launch; online, every launch loads the newest deploy first. Only signing in
  again (once a month) needs a network.

- **The data lives in this browser, on this device**, not on Cloudflare (until sync, M4). Clearing
  Safari's website data deletes it. Use **Settings → Export Data** now and then; *Restore Data*
  brings it back. A backup from the web restores only on the web.
- iOS may delete website data of sites not opened for several weeks; using the app regularly, or
  having it on the home screen, avoids that.
- To lock the site again: Zero Trust → Access → Applications → Fit Fuel → policies.
