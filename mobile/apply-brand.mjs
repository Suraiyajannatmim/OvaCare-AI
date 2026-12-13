import { copyFile, cp, readFile, writeFile } from 'node:fs/promises';
const here = path => new URL(path, import.meta.url);
if (process.argv[2] === 'ios') {
  const assets = './ios/App/App/Assets.xcassets/';
  await copyFile(here('./brand/ios/icon.png'), here(assets + 'AppIcon.appiconset/AppIcon-512@2x.png'));
  await Promise.all(['-2','-1',''].map(suffix =>
    copyFile(here('./brand/ios/splash.png'), here(assets + 'Splash.imageset/splash-2732x2732' + suffix + '.png'))));
} else {
  await cp(here('./brand/android/'), here('./android/app/src/main/res/'), { recursive: true, force: true });
}

const ios = process.argv[2] === 'ios';
const file = here(ios ? './ios/App/App/Info.plist' : './android/app/src/main/AndroidManifest.xml');
const xml = await readFile(file, 'utf8');
const marker = ios ? '</dict>\n</plist>' : '</activity>';
const config = ios ? `<key>CFBundleURLTypes</key>
    <array><dict><key>CFBundleURLSchemes</key><array><string>com.ovacare.ai.qa</string></array></dict></array>`
  : `<intent-filter>
                <action android:name="android.intent.action.VIEW"/>
                <category android:name="android.intent.category.DEFAULT"/>
                <category android:name="android.intent.category.BROWSABLE"/>
                <data android:scheme="com.ovacare.ai.qa" android:host="auth" android:path="/callback"/>
            </intent-filter>`;
const withoutCallback = xml.replace(config + '\n', '');
const enabled = process.env.OVACARE_NATIVE_AUTH === '1';
if (enabled && !withoutCallback.includes(marker)) throw new Error('Missing native authentication configuration marker');
const updated = enabled ? withoutCallback.replace(marker, config + '\n' + marker) : withoutCallback;
if (updated !== xml) await writeFile(file, updated);
