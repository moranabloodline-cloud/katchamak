export const originalImageLimit = 20 * 1024 * 1024;
export type OriginalImageType = 'image/png' | 'image/jpeg' | 'image/webp';

export function validOriginalImageId(value: unknown): value is string {
  return typeof value === 'string' && /^image-[0-9a-f]{64}$/.test(value);
}

export function originalImageType(header: Uint8Array): OriginalImageType | undefined {
  if ([137,80,78,71,13,10,26,10].every((byte,index)=>header[index]===byte)) return 'image/png';
  if (header[0]===255 && header[1]===216 && header[2]===255) return 'image/jpeg';
  if (header.length>=12 && String.fromCharCode(...header.subarray(0,4))==='RIFF' &&
      String.fromCharCode(...header.subarray(8,12))==='WEBP') return 'image/webp';
}

export async function originalImageId(bytes: ArrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return 'image-' + Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}
