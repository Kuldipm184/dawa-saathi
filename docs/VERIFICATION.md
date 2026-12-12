# Verification record

| Check | Observed result |
|---|---|
| Node 24 built-in test runner | 22 passing tests including HTTP integration with a temporary database |
| Server restart | Family and private mode persisted. Revoked sessions lost access. No plaintext sample medicine string in the database check. |
| Local HTTP browser flow | Passed with a Chromium-based Qt WebEngine. Created an account, rendered QR, scheduled a reminder, joined in Hindi, completed practice, simulated offline Taken and verified later sync from a separate caregiver session. Private mode hid the activity. |
| Single-file browser flow | Passed with the same engine. Exercised sample alert, Hindi snooze, Taken, pause, resume, reports, automatic timeout and caregiver phone correction. |
| Layout | Inspected desktop and phone-sized local renderings. |
| Android and iOS | Source supplied. Native compilers, simulators and physical phones were unavailable. No binary or verified build. |
| External delivery | No real OTP messages, push notifications, WhatsApp messages or invites sent. No paid services activated. |
| Playwright | Python runner supplied. Local browser checks used the same JavaScript test drivers in Qt Chromium because the standalone Playwright browser was unavailable. |
| Remaining checks | Camera scan of QR, actual audio and vibration, print output across devices, OEM power behavior, user acceptance, provider failures, load, privacy, security, accessibility, store compliance and billing. |

The simulated offline test temporarily disables requests in the browser and advances a test clock. It is not equivalent to a locked phone in airplane mode. The normal and important thresholds are covered in deterministic tests. Physical delivery and latency targets remain unknown.
