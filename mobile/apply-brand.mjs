import { copyFile, cp } from 'node:fs/promises';
const here = path => new URL(path, import.meta.url);
if (process.argv[2] === 'ios') {
  const assets = './ios/App/App/Assets.xcassets/';
  await copyFile(here('./brand/ios/icon.png'), here(assets + 'AppIcon.appiconset/AppIcon-512@2x.png'));
  await Promise.all(['-2','-1',''].map(suffix =>
    copyFile(here('./brand/ios/splash.png'), here(assets + 'Splash.imageset/splash-2732x2732' + suffix + '.png'))));
} else {
  await cp(here('./brand/android/'), here('./android/app/src/main/res/'), { recursive: true, force: true });
}
