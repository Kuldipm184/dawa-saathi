# Pilot and release checklist

Use fictional test profiles. Never depend on this build for medicine, emergency response or medical advice. Keep the existing reminder method in place. Obtain consent before enrollment. Do not upload production health data to the demo.

## First local run

1. Install Node.js 24 or later. From this directory's parent, run `npm start`.
2. Open **http://127.0.0.1:8787**. Use **Explore sample family** for an existing schedule or enter a fictional number such as **+12025550101**. The test code appears in the sign-in form.
3. Choose **Add a family member**. Set a name, relationship, language and IANA time zone. Copy the six digits. Each invitation expires after 30 minutes. Generating another one replaces the old code.
4. Set a reminder two or three minutes ahead in the receiver's time zone. Select **Add medicine**, then **Another time** for additional daily times. The advanced controls use ascending minutes. For an accelerated local test, use **0, 1, 2, 3, 4, 5** for a normal reminder.
5. Open the same address in a private browser window with separate storage. Select **परिवार से जुड़ें**, enter the code, review the consent screen and agree. Tap **दवा ले ली** on the clearly marked practice reminder. No medicine is involved.
6. Leave the pages open. Let the first test go unanswered for three minutes. Check for **No response yet** on the caregiver screen. Confirm the test in the parent window and check that the alert closes after refresh. Browser foreground polling runs every 20 seconds.
7. In **Reports**, inspect the missed list and the four counts in the daily breakdown. An active trial unlocks **Doctor PDF**. Choose Save as PDF in the system print dialog. On iOS open the print preview to share it. Save the JSON export only in a private location.
8. Use **Settings** to erase the family after testing. In the parent view, leave the family to erase that person's record immediately. A receiver cannot currently recover a lost device session. Test this limitation before enrolling anyone.

## Recurrence acceptance fixture

The automated fixture covers the supplied December 9, 2026 to January 7, 2027 window. It checks the schedule only. Times and dose fields in the tests are synthetic placeholders. Enter verified instructions and local times separately. Never infer dosage, time or frequency from the test.

| Entry | Repetition | Last day | Occurrences with one time each |
|---|---|---|---:|
| Hair Rest | Daily | Jan 7 | 30 |
| Hair Vitamin | Daily | Jan 7 | 30 |
| Night lotion | Mon, Wed, Fri | Jan 7 | 13 |
| Scalp oil | Tue, Thu, Sat | Jan 7 | 13 |
| Ketoconazole | Tue, Thu, Sat | Jan 7 | 13 |
| Nasal drops | Daily test case | Dec 29 | 21 |

The app schedules prospectively after both consent and creation. It does not fill earlier dates with inferred missed doses. A streak counts fully confirmed scheduled days in the selected period. Today contributes once all due entries are confirmed. Days without due entries do not break the streak. The denominator includes every due entry including pending, skipped and missed entries. A late confirmation counts as taken. A late status is assigned for a time explicitly entered or a tap more than 10 minutes after the scheduled time.

## Device validation still required

Record model, OS, app version, battery mode, exact alarm and notification permissions, time zones, scheduled UTC, actual posting time, user action, escalation threshold, provider acceptance, and observed receipt. Record missing observations too. Use Android and iOS physical devices and at least one Xiaomi, Samsung, Vivo and Oppo phone. Test both languages, large text and screen readers.

| Case | Check |
|---|---|
| Airplane mode | Preload the schedule, disconnect, lock the screen and take a test action offline. Reconnect and verify one decrement and the original action timestamp. |
| Reboot five minutes early | Check restoration after unlock. Test before unlock separately. |
| Force stop and battery saver | Record actual suppression and how the caregiver sees stale device status. Do not assume the OS will deliver. |
| Notification or exact permission revoked | Reopen, check health warnings and verify the next scheduled alert after re-enabling. |
| Two doses five minutes apart | Test locked and unlocked, idle and charging. Verify separate IDs and both actions. |
| Midnight | Snooze a 23:55 reminder. Check the next day at 00:05 and the original local date. |
| Travel and DST | Switch India to New York and reopen. Confirm local wall times and a caregiver banner. Check spring 02:35 and repeated autumn 01:30. |
| Clock drift | Shift by six minutes. Reopen and check caregiver warning and reconciliation. |
| Alert ladder | Normal 0/10/20/30/60/120 and Important 0/5/15/30/60. Test acknowledgment, quiet hours, delayed network, offline conflicts and late overrides. |
| Privacy | Disable sharing before and during a dose. Check a separate viewer, export, push, app restart and revocation. Verify cached reminders on any disconnected phone separately. |

A scheduled job, a posted OS notification, a provider acknowledgment, a device receipt and a person hearing a reminder are distinct observations. The report counts recorded signals within 60 seconds. Its p95 uses received alerts only, including delayed uploads. Validate independently with timestamped devices. The 99.5% target and 2-minute p95 are unmeasured. Conduct the five interviews in the brief before opening a real pilot.
