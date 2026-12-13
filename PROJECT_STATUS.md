# OvaCare AI project status

Last updated December 13, 2026, Bangladesh time. This release was prepared from `aed33e4` on `live-integration`. The original main checkout and the hosted Supabase data model were preserved.

## Stage completed

- Reproduced the existing frontend QA failure. A local table-header variable shadowed the localization helper and prevented Subscription from rendering. Both checkout suites now exercise the restored screen.
- In this branch, document transcription and editing precede confirmation. Explanations require a current verified report. The legacy preliminary endpoint now rejects unverified interpretation. Basic explanations and provider fallbacks cannot replace an existing premium interpretation.
- The Guide checks urgent messages before reading health context or consuming quota. Expanded Bangla and Banglish emergency matching and medication-dose filters. The Guide uses bounded provider attempts and can give its fallback time to return.
- Started PCOS in the selected interface language. Added translations to report review, native reminders, export, and assessment flows. Switching language redraws the active screen and retains guest records and its simulated membership. Unsaved component inputs can still be lost.
- Added local A4 PDF generation with a bundled Bengali font and optional patient notes. Native sharing attaches a PDF. Notes are included in the local PDF and excluded from the server share request. The native PDF uses rendered pages, so its text is not selectable.
- Added opt-in native notification permissions and reconciliation for planned care tasks, medication reminders, and an optional daily check-in in Bangladesh time. The lock screen shows a generic message. The plan covers at most 56 events, 14 days of daily schedules, and 30 days of scheduled tasks. App resume refreshes it. Delivery is best effort.
- Native sessions use Android KeyStore-backed storage and iOS Keychain without iCloud synchronization. The first native read migrates an existing WebView session after the encrypted write succeeds.
- Added branded launcher and splash images. Updated install icons and the offline shell. Reduced empty desktop dashboard card space.

## Verification and deployment

- The branch fast-forward from `489db2b` to `aed33e4` generated a protected Vercel preview. Vercel reported the build ready and its authenticated fetch returned HTTP 200 for `live.html`. The main branch and production deployment were excluded from this release.
- Supabase project `sghdlolcsnujxwchacoh` serves Edge Function `api` version 13. Before deployment, the exact v12 bundle was saved privately and compared with the Git baseline. A verified local Git bundle and rollback ref preserve `489db2b`. This release applied no database migrations. Hosted metadata shows RLS on every public table and a private reports bucket.
- A disposable synthetic account signed in against hosted Auth in mobile-width Chromium and reached onboarding. The browser test used the Cloud-served frontend against the real backend. Simulated monthly checkout activated Plus and unlocked the gated Doctor Visit Summary. The server rejected a share without the correct review hash. A reviewed link opened anonymously, stopped opening after revocation, and returned HTTP 404 when the synthetic fixture was moved beyond its expiration. The cancellation request succeeded. Checkout used demo mode.
- The hosted model probe performed live generation with Gemini and Groq. Some Gemini candidates returned 503 or timed out while other models passed. Both Gemini and Groq Vision independently read a synthetic PNG through the hosted scanner and agreed on one extracted value. Hosted English and Bangla Guide requests used Groq. Bangla emergency handling returned localized urgent guidance without provider or health context. A forced live provider outage was outside this check.
- Hosted report checks confirmed a private PNG upload, public access denial, HTTP 401 without a session, HTTP 409 before human verification, and HTTP 404 for an unknown report version. The scanner matched the printed synthetic hemoglobin value of 11.3. No observation was available to chart before review. Explicit confirmation created the verified observation and unlocked the hosted explanation. A second session on the same account saw the observation. A second disposable account could not read the report or chart observation, receive an explanation, or sign its private object URL.
- The local Chromium guest regression passed at mobile width, including isolation, simulated checkout and bilingual consent-scoped export. Earlier Chromium and offline PWA checks covered onboarding, report review and the installed guest shell. The share controls and report review received additional Bangla text. The complete catalog and dynamic strings still need a language review.
- Rebuilt and signature-verified the Android debug APK. Its embedded frontend matched the current bundle. SHA-256 `8250ad7f3c7ee4321f7edd51631b3b93c8d5288e1716100eba2a31556f717b92`.
- The opt-in PKCE build accepts only the app callback URI and a single authorization code. Android intent filter and iOS URL registration were checked, including removal when the build flag is off. The APK uses web confirmation and recovery by default pending the exact Supabase redirect allowlist and end-to-end device testing. iOS asset and plugin sync succeeded on Linux. Xcode, CocoaPods, signing and an iOS device or simulator are required for a native build.

## Remaining release gates

1. Test Android installation, uploads from camera/gallery/PDF providers, encrypted session migration, the share sheet and notification delivery on a physical device. Verify native email confirmation and recovery after enabling the redirect on the hosted Auth project.
2. Complete iOS signing and on-device checks, including iPhone PWA installation. Health Connect and HealthKit await device testing and a consent, data mapping and revocation review. Manual tracking remains available.
3. Complete the Bangla interface review, broader synthetic PDF and ultrasound validation, and forced failover coverage. Vercel preview protection also needs to be considered when sharing links with clinicians.
4. Obtain clinical content review and resolve the outstanding Supabase advisor findings for mutable search paths, security-definer exposure and leaked-password protection. Catalog checks confirmed fixed search paths for the four authenticated report-management RPCs and denial to anonymous callers.

Use synthetic records for competition demos. The preview and debug APK are suitable for QA. Production readiness remains pending.
