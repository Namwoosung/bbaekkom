import RNFS from 'react-native-fs';

const CAPTURE_GUIDE_CACHE_FILE = `${RNFS.CachesDirectoryPath}/capture-guide-preference.json`;

type CaptureGuidePreference = {
  hideGuide: boolean;
};

export async function getShouldHideCaptureGuide() {
  try {
    if (!(await RNFS.exists(CAPTURE_GUIDE_CACHE_FILE))) {
      return false;
    }

    const content = await RNFS.readFile(CAPTURE_GUIDE_CACHE_FILE, 'utf8');
    const preference = JSON.parse(content) as Partial<CaptureGuidePreference>;
    return preference.hideGuide === true;
  } catch {
    return false;
  }
}

export async function saveShouldHideCaptureGuide(hideGuide: boolean) {
  const preference: CaptureGuidePreference = { hideGuide };
  await RNFS.writeFile(
    CAPTURE_GUIDE_CACHE_FILE,
    JSON.stringify(preference),
    'utf8',
  );
}
