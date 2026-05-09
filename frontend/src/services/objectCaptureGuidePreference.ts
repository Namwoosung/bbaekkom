import * as Keychain from 'react-native-keychain';

const OBJECT_CAPTURE_GUIDE_SERVICE = 'objectCaptureGuide.seen';
const OBJECT_CAPTURE_GUIDE_KEY = 'hasSeenObjectCaptureGuide';
const OBJECT_CAPTURE_GUIDE_SEEN_VALUE = 'true';

export async function hasSeenObjectCaptureGuide() {
  const credentials = await Keychain.getGenericPassword({
    service: OBJECT_CAPTURE_GUIDE_SERVICE,
  });

  return credentials?.password === OBJECT_CAPTURE_GUIDE_SEEN_VALUE;
}

export async function markObjectCaptureGuideSeen() {
  await Keychain.setGenericPassword(
    OBJECT_CAPTURE_GUIDE_KEY,
    OBJECT_CAPTURE_GUIDE_SEEN_VALUE,
    {
      service: OBJECT_CAPTURE_GUIDE_SERVICE,
    },
  );
}
