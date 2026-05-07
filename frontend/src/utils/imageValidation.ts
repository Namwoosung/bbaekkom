import RNFS from 'react-native-fs';
import type { Asset } from 'react-native-image-picker';

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const;
const BYTES_TO_READ = 4;

type AllowedImageMimeType = 'image/jpeg' | 'image/png';

type ImageValidationResult =
  | {
      isValid: true;
      mimeType: AllowedImageMimeType;
    }
  | {
      isValid: false;
      message: string;
    };

const EXTENSION_TO_MIME_TYPE: Record<
  (typeof ALLOWED_EXTENSIONS)[number],
  AllowedImageMimeType
> = {
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
};

export async function validateImageAsset(
  asset: Pick<Asset, 'base64' | 'fileName' | 'originalPath' | 'uri'>,
): Promise<ImageValidationResult> {
  const extension = getFileExtension(asset.fileName ?? asset.uri);

  if (!isValidExtension(extension)) {
    return {
      isValid: false,
      message: '허용되지 않는 확장자입니다. jpg, jpeg, png만 가능해요.',
    };
  }

  const bytes = await readImageHeaderBytes(asset);
  const actualMimeType = getMimeTypeFromMagicNumber(bytes);

  if (!actualMimeType) {
    return {
      isValid: false,
      message: '확장자는 이미지지만, 실제 내용은 이미지가 아니에요.',
    };
  }

  if (actualMimeType !== EXTENSION_TO_MIME_TYPE[extension]) {
    return {
      isValid: false,
      message: '파일 확장자와 실제 이미지 형식이 일치하지 않아요.',
    };
  }

  return {
    isValid: true,
    mimeType: actualMimeType,
  };
}

function isValidExtension(
  extension: string | null,
): extension is (typeof ALLOWED_EXTENSIONS)[number] {
  return (
    extension !== null &&
    ALLOWED_EXTENSIONS.includes(
      extension as (typeof ALLOWED_EXTENSIONS)[number],
    )
  );
}

function getFileExtension(filename?: string | null) {
  const extension = filename?.split('.').pop()?.toLowerCase();

  if (!extension || extension === filename?.toLowerCase()) {
    return null;
  }

  return extension;
}

function getMimeTypeFromMagicNumber(
  bytes: number[],
): AllowedImageMimeType | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    return 'image/jpeg';
  }

  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }

  return null;
}

async function readImageHeaderBytes(
  asset: Pick<Asset, 'base64' | 'originalPath' | 'uri'>,
) {
  if (asset.base64) {
    return decodeBase64Bytes(asset.base64.slice(0, 8), BYTES_TO_READ);
  }

  const imagePath = await getReadableImagePath(asset);
  const headerBase64 = await RNFS.read(imagePath, BYTES_TO_READ, 0, 'base64');

  return decodeBase64Bytes(headerBase64, BYTES_TO_READ);
}

async function getReadableImagePath(
  asset: Pick<Asset, 'originalPath' | 'uri'>,
) {
  const candidates = [asset.originalPath, asset.uri].filter(
    (path): path is string => Boolean(path),
  );

  for (const candidate of candidates) {
    if (candidate.startsWith('content://')) {
      try {
        const stat = await RNFS.stat(candidate);
        if (stat.originalFilepath) {
          return stat.originalFilepath;
        }
      } catch {
        continue;
      }
    }

    return stripFileUriScheme(candidate);
  }

  throw new Error('선택한 이미지 파일을 읽을 수 없어요.');
}

function stripFileUriScheme(uri: string) {
  return uri.startsWith('file://') ? uri.slice('file://'.length) : uri;
}

function decodeBase64Bytes(base64: string, maxBytes: number) {
  const bytes: number[] = [];
  const cleanBase64 = base64.replace(new RegExp('=+$'), '');

  for (let index = 0; index < cleanBase64.length && bytes.length < maxBytes; ) {
    const encoded1 = getBase64Value(cleanBase64.charAt(index++));
    const encoded2 = getBase64Value(cleanBase64.charAt(index++));
    const encoded3 = getBase64Value(cleanBase64.charAt(index++));
    const encoded4 = getBase64Value(cleanBase64.charAt(index++));

    if (encoded1 < 0 || encoded2 < 0) {
      break;
    }

    bytes.push(encoded1 * 4 + Math.floor(encoded2 / 16));

    if (encoded3 >= 0 && bytes.length < maxBytes) {
      bytes.push((encoded2 % 16) * 16 + Math.floor(encoded3 / 4));
    }

    if (encoded4 >= 0 && bytes.length < maxBytes) {
      bytes.push((encoded3 % 4) * 64 + encoded4);
    }
  }

  return bytes;
}

function getBase64Value(character: string) {
  const code = character.charCodeAt(0);

  if (code >= 65 && code <= 90) {
    return code - 65;
  }

  if (code >= 97 && code <= 122) {
    return code - 71;
  }

  if (code >= 48 && code <= 57) {
    return code + 4;
  }

  if (character === '+') {
    return 62;
  }

  if (character === '/') {
    return 63;
  }

  return -1;
}
