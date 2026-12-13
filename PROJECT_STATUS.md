# OvaCare AI project status

Last updated December 13, 2026, Bangladesh time. Work is based on `live-integration` at upstream `489db2b`. The original main checkout and the existing hosted Supabase data model were preserved.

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

- Upstream GitHub Actions reported frontend QA failure and Android success at `489db2b`. Stage changes remain local.
- Local Chromium suites use mocked services for sign-in, onboarding, billing, report review, verified charting, and Guide rendering. The guest suite blocks network services and checks fictional data, billing, consent-scoped bilingual export, Bangla PCOS, and guest reset.
- Passed the offline PWA guest launch after service-worker install, using Chromium with networking disabled. Reviewed desktop and mobile screenshots.
- Focused tests passed for timezone calculations, deduplication and redacted notification content, urgent language and dose filtering, and single-page and multipage bilingual A4 generation. Tests on simulator or hardware are separate.
- Built and signature-verified the Android debug APK, checked packaged assets against the current frontend, and served it from the private Cloud preview. SHA-256: `61b90d5aa79b1ba9ded779b3734a7657f8e2c3dc99eebcd43d136c16c0e324e6`. iOS asset and plugin sync succeeded; Linux lacks Xcode and CocoaPods, so no iOS binary was assembled.
- The hosted Supabase project has 16 applied migrations and an active `api` Edge Function. Read-only metadata confirmed RLS on every public table, a private reports bucket, and 50 published directory listings across 17 districts. No patient records were read or changed.
- The hosted Edge Function still uses its previously deployed version. The report gate and other server changes need an approved deployment. Verify them using disposable authenticated accounts and synthetic reports. Live provider behavior and share-link revocation and expiration are pending.
- The security advisor flags a mutable search path, authenticated access to a security-definer function, and leaked-password protection. Catalog checks confirmed the four authenticated report-management RPCs have fixed search paths and are unavailable to anon. Review the remaining advisor findings before any production change. An enabled RLS table without client policies may be intentional for server-only data.

## Next priorities and release gates

1. Verify hosted cross-account and private bucket behavior, explanation gating, downgrade without overwrite, actual Gemini/Groq fallback, and expiry/revocation of synthetic summary links after approved staging or release.
2. Finish Bangla rollout across all screens and dynamic statuses. Keep user-entered text, lab values and original units intact.
3. Test Android APK installation, Camera, gallery and PDF providers, storage migration, share sheet, keyboard and local notification delivery on a physical device. Add verified app links and email confirmation/password recovery callbacks using an approved redirect domain and configuration.
4. Build and sign iOS on a Mac with Xcode, CocoaPods and an Apple signing team. Test safe areas, file import/share, notification permissions and lifecycle on device.
5. Expand OCR quality and evidence review, add optional period reminders, and evaluate Health Connect and Apple HealthKit with explicit permissions and manual fallback. Add only source-verified clinicians when expanding the directory.

The existing guest demo and simulated BDT 199 monthly / BDT 1,999 yearly Plus checkout remain in place. Hosted sign-in and provider QA, device checks, clinical content approval and production publishing remain release gates.
