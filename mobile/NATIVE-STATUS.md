# OvaCare mobile integration

The mobile package uses the existing live-integration workspace and Supabase backend, not a parallel Express/Prisma system. The web and mobile interfaces share the existing care features, data ownership controls, and subscription logic.

## Build
- Install dependencies from mobile/package.json: npm install
- Android first build: npm run android:init; then run Gradle assembleDebug in android.
- Android subsequent builds: npm run android:sync
- iOS on a supported Mac with Xcode and CocoaPods: npm run ios:init, npm run ios:open; configure a development signing team and test on simulator/device. Use npm run ios:sync for later changes.
- Existing app identifier remains com.ovacare.ai.qa. This is a development build, not a store release.

## Native functionality
- Android hardware Back closes the current dialog/menu or goes to the previous OvaCare page.
- External HTTPS source/directions links open in the system browser.
- Reviewed visit notes and visit summaries may be shared as text using the system share sheet, after explicit confirmation.
- Share links use the web preview address, not the localhost origin of the packaged app. Preview access protection may still prevent recipients from opening them.
- Email confirmation and password recovery link back to the web preview. Native deep-link return is not implemented.
- Browser PDF export remains available in the web application. Native PDF export and native background push are not implemented; the app states these limitations.
- Existing web session storage is retained; native secure-storage migration and biometrics require separate work.
- No store publication or physical-device verification is implied by an Android debug build.

Use only fictional records in the competition preview. Do not expose medical data or private preview credentials in logs, issue reports or build artifacts.
