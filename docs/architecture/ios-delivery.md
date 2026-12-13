# iOS delivery

> **Now: the web app.** Since [ADR 0012](../adr/0012-web-app-is-the-iphone-path.md) the iPhone runs
> the web build from Cloudflare Pages, behind Cloudflare Access, added to the home screen. Every
> merge to `main` deploys it ([guides/web-hosting.md](../guides/web-hosting.md)). The three native
> stages below are **deferred**; they stay here for when a native release is reopened.

```mermaid
flowchart LR
    dev["Merge to main"] --> ci["GitHub Actions<br/>Web deploy"]
    ci --> pages["Cloudflare Pages<br/>fit-fuel-mobile.pages.dev"]
    pages --> access["Cloudflare Access<br/>GitHub or e-mail code"]
    access --> phone["Fit Fuel on the iPhone<br/>home-screen web app"]
```

## Deferred: native stages

How a commit ends up running on the iPhone, in three stages: free sideloading now, paid developer
account later, unlisted App Store release at the end. No Mac is required for any stage; a Mac only
adds the iOS Simulator and Xcode debugging. Decision:
[ADR 0004](../adr/0004-ios-distribution-free-first.md).

### Stage 1 — free Apple ID (blocked)

```mermaid
flowchart LR
    dev["Commit on main<br/>(release merge)"] --> ci["Cloud build<br/>GitHub Actions macOS runner<br/>or EAS Build"]
    ci --> ipa["Unsigned .ipa<br/>(build artifact)"]
    ipa --> ss["SideStore on the iPhone<br/>signs with your free Apple ID"]
    ss --> phone["Fit Fuel on iPhone"]
    ss -. "re-signs every 7 days<br/>automatically in the background" .-> phone
```

How: on GitHub, Actions → **iOS unsigned build** → *Run workflow* (it also runs for a `v*` tag).
The `.ipa` is attached to the run as the artifact `FitFuel-unsigned-ipa` for 30 days. The workflow
is `.github/workflows/ios-unsigned.yml`.

Limits: signing expires after 7 days (SideStore refreshes it), at most 3 sideloaded apps, and some
capabilities (for example push notifications) are not available.

### Stage 2 — Apple Developer Program, $99 / year

```mermaid
flowchart LR
    dev["Commit on main"] --> eas["EAS Build<br/>manages certificates<br/>and signing"]
    eas --> tf["TestFlight<br/>internal testing,<br/>no App Review"]
    tf --> phone["Fit Fuel on iPhone"]
    eas -. "alternative" .-> adhoc["Ad-hoc build<br/>for your registered device"] -.-> phone
```

Nothing is published yet. TestFlight builds expire after 90 days (a new upload resets that);
ad-hoc builds last as long as the certificate, one year. This stage is for testing the release
pipeline, not the end state.

### Stage 3 — App Store, unlisted

The only way the app keeps running without any re-signing or re-installing. Published as an
**unlisted** App Store app: it goes through App Review, but does not appear in search; only people
with the link can find it. Apple's rules still apply in full (privacy policy, privacy labels,
account deletion if accounts exist).

```mermaid
flowchart LR
    dev["Release merge<br/>to main"] --> eas["EAS Build<br/>production profile"]
    eas --> submit["EAS Submit<br/>→ App Store Connect"]
    submit --> review["App Review<br/>(reviewer gets a demo<br/>account for cloud features)"]
    review --> store["App Store<br/>unlisted distribution"]
    store --> phone["Fit Fuel on iPhone<br/>installed like any app,<br/>never expires"]
```

The $99 membership still has to be renewed every year, or the app is taken off the store. A copy
already installed keeps working. Who may use the cloud side once strangers can install the app:
[ADR 0005](../adr/0005-cloud-access-owner-only.md).
