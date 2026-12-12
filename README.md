# Dawa Saathi • 0.1 pilot

This private development build implements a shared caregiver and receiver workflow. It can be run locally with synthetic data. It has not been certified for medicine use or tested on a physical phone. Keep your existing reminder method.

## Run in two minutes

Use **Node.js 24**. The local server has no npm runtime dependencies. Unzip the project, open a terminal in `dawa-saathi` and run the following.

```sh
node --version
npm start
```

Open [the local app](http://127.0.0.1:8787/). Choose **Explore sample family** for a populated caregiver dashboard. To test a full family, sign in with a fictitious international phone number. The local one-time code appears on screen. Use a second private window for the care receiver. Follow [the pilot walkthrough](docs/PILOT.md) for the invitation, consent, offline and escalation exercises.

For a single-file tour, run `node bundle.mjs`. Open the resulting **Dawa-Saathi-Demo.html** in a browser. Press **Parent view**, tap **दवा ले ली**, then switch back. The sample clock starts at 11:14 in India. **+10 min** advances both views. **Reset** or reloading restores sample data. The standalone sample does not send messages, use an account, persist family records, or schedule background alarms.

## Design choices

The shared HTML, CSS and JavaScript app runs in a browser and inside Android WebView and iOS WKWebView. Android uses Kotlin for alarms, boot restoration, notifications and optional Hindi speech. iOS uses Swift for local notifications, APNs, print and sharing. The server is a single Node process with a local SQLite database. This architecture enables one executable UI and scheduler across the pilot without a hosted account. A move to a multi-instance service would require a shared database and durable worker coordination.

| Path | Responsibility |
|---|---|
| ui/core.js | IANA wall times, DST, schedule expansion, action conflict resolution, refills and reporting |
| ui/family.js | Consent, private windows, access roles, trial triggers, escalation and filtered views |
| ui/app.js | Parent and caregiver UI, native bridge, offline queue, onboarding and print layout |
| ui/sample.js and ui/sandbox.js | Isolated sample data and simulated clock, excluded from native builds |
| server.mjs | Local app, API, invite redemption, encrypted persistence, view audit, 20-second escalation sweep |
| providers.mjs | Twilio Verify SMS sign-in, FCM HTTP v1, direct APNs |
| android and ios | Native projects that load bundled assets and contact a configured HTTPS API |
| tests | Domain, multi-account HTTP and browser acceptance checks |
| vendor/QRCode | Vendored QR encoder from qrcode-terminal, with original notices and license |

## Test and package

```sh
npm test
npm run bundle
python3 -m pip install playwright
python3 -m playwright install chromium
npm run e2e
```

The first command runs Node tests without external services. The browser runner uses Python and Playwright. It spawns an isolated, temporary local server. The time shim is loaded by the test process only. The two JavaScript browser flows have also been exercised with a local Qt Chromium engine. See [verification notes](docs/VERIFICATION.md) for what ran here.

## Hosting and native builds

Follow [the operations guide](docs/OPERATIONS.md). The included GitHub Actions workflow runs checks and attempts a debug APK and an unsigned iOS simulator build when placed in a repository with Actions enabled. The workflow has not been run here. Without a configured HTTPS origin the workflow compiles against an intentionally nonfunctional placeholder. No accounts, domains, cloud resources or app-store submissions were created.

## Scope and limitations

- **Working locally** — family creation, demo OTP, one-time invite and QR, Hindi-first consent, test reminder, dose actions, schedule editing, family reports, quiet windows, refills, private mode, secondary roles, audit history, JSON export and deletion. The PDF action uses the operating system's print dialog.
- **Native source awaiting verification** — Android alarm permissions, reboot and clock broadcasts, Hindi speech, full-screen intent, inexact fallback, FCM service, iOS time-sensitive notifications and APNs. A test reminder uses a generic notification. Background push contents deliberately omit names and medicines. Open the app to see details and actions.
- **External services required** — live OTP, push delivery, HTTPS deployment, signing, entitlement approval and any distribution. The trial and plan limits have server logic. There is no payment collection, subscription verification or live upgrade path. Use synthetic test accounts.
- **Remaining product work** — automatic gradual travel adjustments, Android foreground-service fallback, custom sounds and progressive volume, complete device telemetry, verified remote schedule refresh while closed, a recovery flow for a lost parent session, reliable background cancellation on revoke, production incident monitoring and optional medicine photos. WhatsApp is a manual invitation share link. Automated WhatsApp and SMS escalation, additional languages, and an email digest remain future work.
- **Trust boundary** — the app records confirmations. It cannot tell whether someone physically took medicine. A network outage may cause a false alert before a queued tap syncs. Browser reminders require an open page. Never rely on this build for emergencies. No clinical or legal compliance claim is made.
