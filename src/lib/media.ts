/** The real type of an uploaded file, read from its first bytes: the name and stated type can be wrong. Null when not allowed. */
export function sniff(b: Uint8Array): { type: string; ext: string; kind: 'audio' | 'image' } | null {
  const at = (i: number, s: string) => [...s].every((c, n) => b[i + n] === c.charCodeAt(0));
  if (b[0] === 0x89 && at(1, 'PNG')) return { type: 'image/png', ext: 'png', kind: 'image' };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: 'image/jpeg', ext: 'jpg', kind: 'image' };
  if (at(0, 'RIFF') && at(8, 'WEBP')) return { type: 'image/webp', ext: 'webp', kind: 'image' };
  if (at(0, 'RIFF') && at(8, 'WAVE')) return { type: 'audio/wav', ext: 'wav', kind: 'audio' };
  if (at(0, 'ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0)) return { type: 'audio/mpeg', ext: 'mp3', kind: 'audio' };
  if (at(4, 'ftypM4A')) return { type: 'audio/mp4', ext: 'm4a', kind: 'audio' };
  return null;
}
