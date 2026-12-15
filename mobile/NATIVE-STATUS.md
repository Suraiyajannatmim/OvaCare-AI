# OvaCare mobile integration

The mobile package uses the existing live-integration workspace and Supabase backend, not a parallel Express/Prisma system. The web and mobile interfaces share the existing care features, data ownership controls, and subscription logic.

## Build
- Install dependencies from mobile/package.json: npm ci
- Android first build: npm run android:init; then run Gradle assembleDebug in android.
- Android subsequent builds: npm run android:sync
- iOS on a supported Mac with Xcode and CocoaPods: npm run ios:init, npm run ios:open; configure a development signing team and test on simulator/device. Use npm run ios:sync for later changes.
- Existing app identifier remains com.ovacare.ai.qa. This is a development build, not a store release.

## Native functionality
- Android hardware Back closes the current dialog/menu or goes to the previous OvaCare page.
- External HTTPS source/directions links open in the system browser.
- Reviewed visit notes can be shared as text. Doctor Visit Summaries are rendered on-device as A4 PDFs and attached to the native share sheet after confirmation. The Bengali font is bundled.
- Share links use the web preview address, not the localhost origin of the packaged app. Preview access protection may still prevent recipients from opening them.
- The default build sends email confirmation and recovery to the web preview. An opt-in device QA build supports native PKCE callbacks. Add the exact `com.ovacare.ai.qa://auth/callback` redirect to the Supabase Auth URL allowlist before building with `OVACARE_NATIVE_AUTH=1 npm run android:sync` or the corresponding iOS command. Run init with that variable for a first build. Open the message on the device that requested it. Verify a fresh sign-in and a password reset from both a cold launch and a running app before enabling this for a release.
- Health Connect and HealthKit are outside this build. OvaCare continues to use manual entry. Device permissions, revocation, record mapping, and platform review have to be verified before syncing health data.
- Weekly summary reminder: when daily wellness reminders are on, a Sunday 19:30 (Bangladesh time) notification says the weekly summary is ready. Lock-screen text never contains health details.
- Visit-summary share links show a QR code generated on the device (vendored library, works offline).
- Native local reminders can work while the app is closed, subject to operating-system settings. Reopen the app to reconcile upcoming reminders. Delivery is best effort.
- Native sessions use Android KeyStore-backed storage or iOS Keychain. Existing WebView sessions are migrated on read. Biometrics are pending.
- No store publication or physical-device verification is implied by an Android debug build.

Use only fictional records in the competition preview. Do not expose medical data or private preview credentials in logs, issue reports or build artifacts.
