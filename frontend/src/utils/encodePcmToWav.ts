type WavEncodeOptions = {
  sampleRate: number;
  channels: 1;
  bitsPerSample: 16;
};

const WAV_HEADER_BYTES = 44;
const PCM_MAX = 32767;
const PCM_MIN = -32768;
const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function writeAscii(view: DataView, offset: number, value: string) {
  for (let index = 0; index < value.length; index += 1) {
    view.setUint8(offset + index, value.charCodeAt(index));
  }
}

function clampPcm16(sample: number): number {
  return Math.max(PCM_MIN, Math.min(PCM_MAX, Math.trunc(sample)));
}

export function encodePcmToWav(
  pcmSamples: readonly number[],
  { sampleRate, channels, bitsPerSample }: WavEncodeOptions,
): Uint8Array {
  const bytesPerSample = bitsPerSample / 8;
  const dataSize = pcmSamples.length * bytesPerSample;
  const buffer = new ArrayBuffer(WAV_HEADER_BYTES + dataSize);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * bytesPerSample, true);
  view.setUint16(32, channels * bytesPerSample, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  pcmSamples.forEach((sample, index) => {
    view.setInt16(
      WAV_HEADER_BYTES + index * bytesPerSample,
      clampPcm16(sample),
      true,
    );
  });

  return new Uint8Array(buffer);
}

export function wavBytesToBase64(bytes: Uint8Array): string {
  let base64 = '';
  let index = 0;

  while (index < bytes.length) {
    const byte1 = bytes[index];
    const byte2 = index + 1 < bytes.length ? bytes[index + 1] : 0;
    const byte3 = index + 2 < bytes.length ? bytes[index + 2] : 0;
    const triplet = (byte1 << 16) | (byte2 << 8) | byte3;

    base64 += BASE64_ALPHABET[(triplet >> 18) & 0x3f];
    base64 += BASE64_ALPHABET[(triplet >> 12) & 0x3f];
    base64 +=
      index + 1 < bytes.length ? BASE64_ALPHABET[(triplet >> 6) & 0x3f] : '=';
    base64 += index + 2 < bytes.length ? BASE64_ALPHABET[triplet & 0x3f] : '=';
    index += 3;
  }

  return base64;
}
