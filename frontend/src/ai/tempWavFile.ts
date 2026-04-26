import RNFS from 'react-native-fs';
import { wavBytesToBase64 } from '../utils/encodePcmToWav';

function createTempWavPath(): string {
  return `${RNFS.CachesDirectoryPath}/vad-utterance-${Date.now()}.wav`;
}

export async function writeTempWavFile(wavBytes: Uint8Array): Promise<string> {
  const tempWavPath = createTempWavPath();

  await RNFS.writeFile(tempWavPath, wavBytesToBase64(wavBytes), 'base64');

  return tempWavPath;
}

export async function deleteTempWavFile(tempWavPath: string): Promise<void> {
  try {
    if (await RNFS.exists(tempWavPath)) {
      await RNFS.unlink(tempWavPath);
    }
  } catch {
    // 임시 파일 삭제 실패가 다음 오디오 처리 흐름을 막지 않도록 무시합니다.
  }
}
