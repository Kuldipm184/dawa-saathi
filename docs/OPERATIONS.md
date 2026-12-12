# Operations and native builds

## Environment isolation

Keep demo, staging and production in separate directories with separate credentials, service accounts, databases and signing identities. Use only generated test data until the physical-device and privacy reviews pass. The server binds to loopback. Never expose the development endpoint, which returns its own OTPs. Set MODE explicitly for hosted builds. A trusted HTTPS proxy must overwrite the X-Real-IP header, rate limit requests and disable sensitive body logging. Serve the UI and API from the same origin. Keep the data directory outside the public web root.

| Variable | Value |
|---|---|
| MODE | live for the external Verify adapter. Other modes are for loopback tests only. |
| PUBLIC_URL | The HTTPS origin with no trailing slash, for example https://pilot.example.org |
| PORT | Loopback port, default 8787 |
| DATA_DIR | Absolute path on a persistent private volume |
| MASTER_KEY | 64 hex characters, generated from 32 random bytes, held in a secrets manager |
| TWILIO_SID, TWILIO_TOKEN, VERIFY_SID | Twilio account and Verify service, required for live OTP |
| FCM_FILE | Read-only absolute path to the server's Firebase service account JSON, for Android push |
| APNS_FILE, APNS_TEAM, APNS_KEY_ID, APNS_BUNDLE | Server-only path to Apple signing key, team ID, key ID and application bundle ID |
| APNS_SANDBOX | Set to 1 for development APNs, otherwise uses production |

Generate a fresh key with `node -p "require('node:crypto').randomBytes(32).toString('hex')"` in a private terminal. Store it separately from the database. The local demo key next to the database is for disposable test data only. Run a supervised **single** Node process using `node server.mjs`. Back up the protected key and database separately. A lost key prevents recovery. Do not point a fresh deployment at an existing volume without checking the key.

SQLite contains encrypted JSON documents using AES-256-GCM with a fresh nonce and authenticated key name per write. Identifiers and record sizes are visible. Lookup keys for phone, invite and session use HMAC. Sessions expire after 90 days. Demo OTPs expire after five minutes. Invitations are bearer secrets valid for one redemption within 30 minutes. Invite links use fragments. Scanning opens the browser join page. Enter the same unused code in the native app when testing native notifications. A code redeemed in a browser cannot be reused on a phone. One caregiver account currently belongs to one family.

The server checks authorization for every operation. Admins can change schedules and confirm by phone. Viewers may review and acknowledge but cannot edit or override. Before consent, caregivers see the configuration they entered. Private intervals suppress sharing, and actions during those windows stay hidden from the family view. The caregiver stock estimate consequently omits private confirmations. One confirmation consumes one counted unit, regardless of free-text dose. Erasure removes active database records. Any external backups, logs or exported reports require their own retention and removal controls.

## Android project

Use Android Studio, JDK 17, Android SDK 36 and Gradle 8.11.1. Run the following from the repository root with the real staging origin.

```sh
PUBLIC_URL=https://pilot.example.org node bundle.mjs --native
gradle -p android assembleDebug
```

For FCM, register the app ID `care.dawa.saathi` in the correct Firebase project and place the Android client configuration at `android/app/google-services.json` before compiling. The build can omit it for local-notification tests. Never add a server service key to a mobile app. The debug artifact should appear under `android/app/build/outputs/apk/debug/`. Run it on a test device. Follow notification, battery and exact-alarm prompts and check full-screen permission independently. The OS controls full-screen presentation. Private content is excluded from lock-screen text.

## iPhone project

On a Mac with Xcode 26 or later and XcodeGen installed, use the following commands from the project root.

```sh
PUBLIC_URL=https://pilot.example.org node bundle.mjs --native
cd ios
xcodegen generate
open DawaSaathi.xcodeproj
```

Select your signing team, register a unique bundle ID, enable Push Notifications and Time Sensitive Notifications, and match APNS_BUNDLE to the ID. The development entitlements file targets sandbox push. Review signing and entitlements for distribution separately. No Critical Alerts entitlement is requested by this build. Use a real iPhone for delivery tests. Ensure the WKWebView can contact the API and that the proxy handles OPTIONS requests from its file origin. The API uses bearer tokens and no cookies.

For GitHub Actions set the repository variable PUBLIC_URL and optionally secret GOOGLE_SERVICES_BASE64 with the base64 Android client JSON. Enable only in a private repository. Never add any server secrets to these mobile jobs. Run a separate review of third-party workflow actions before use.

## Scheduling and measurement

The server plans the current date plus 14 more calendar dates. Native apps refresh pending alarms after opening or foreground sync. Android queues at most 400 and iOS at most 60 future notification requests, including repeat nags. A large schedule can exhaust these sooner. Reopen after changes, travel or permission changes and at least daily during testing. Locally cached schedules cannot reflect an unsynced pause or revocation. Boot restoration uses the last cached timestamps. Travel is detected on foreground check-in. The default preserves local wall-clock times. A caregiver can edit times manually. A repeated wall time fires at its earlier UTC instant. A nonexistent wall time advances to the next valid minute.

Snoozing suppresses new reminders until the selected time. When needed it extends the automatic miss deadline through one minute after the snooze ends. A normal dose inside a sleep window uses silent local reminders and starts escalation offsets at wake time. Important doses bypass quiet hours. The 20-second worker attempts a backup push when there is no recorded fire signal after a minute. A phone may post a local notification without uploading the signal until it reopens. Duplicate backup notifications remain possible. Push retry is bounded by alert resolution and session lifetime. The current implementation records success when at least one device accepts a provider request. It does not retry individual failed tokens after another succeeds.

## Before any real family use

- Replace WebView localStorage for bearer tokens, cached schedules and queued actions with per-device protected storage and secure session recovery. Enforce data cleanup across lost devices, backups, exports and expired sessions. Test access revocation while disconnected.
- Harden abuse prevention, invite attempts, access token rotation, account recovery, API validation, session binding, logs and backup retention. Review health-data handling, consent wording, processor agreements and deletion workflows for the targeted regions. Obtain independent assessments.
- Add background schedule invalidation, persistence and retry monitoring, real alert receipts and on-device checks from the pilot checklist. Verify battery and force-stop limitations before making reliability promises.
- Set up billing and entitlement validation, store artwork, store disclosures, app signing and eligibility reviews. Review localization with Hindi speakers and test TalkBack and VoiceOver.
- Proposed exact-alarm rationale for review — A person explicitly schedules a medication reminder for a local clock time. Delayed delivery can defeat its purpose. The app asks for precise scheduling access and continues with reduced timing precision if access is unavailable.
- Proposed store description — Set up shared reminders with a family member's consent. Confirm, snooze or skip reminders in Hindi or English. Check in when a reminder has no response. This service provides reminders only. It does not provide medical advice or emergency assistance.
