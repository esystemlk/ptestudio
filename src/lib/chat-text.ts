/** Leo's messages use a little Markdown. This turns it into blocks for React, so nothing he writes can run as HTML. */
export interface Block { kind: 'p' | 'h' | 'ul' | 'ol'; lines: string[]; start?: number }
export function blocks(text: string): Block[] {
  const out: Block[] = [];
  let gap = true;
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim(), last = out[out.length - 1];
    if (!line) { gap = true; continue; }
    const h = line.match(/^#{1,6}\s+(.*)/), u = line.match(/^[-*•]\s+(.*)/), o = line.match(/^(\d{1,3})[.)]\s+(.*)/);
    const kind = h ? 'h' : u ? 'ul' : o ? 'ol' : 'p', body = h?.[1] ?? u?.[1] ?? o?.[2] ?? line;
    // List lines stay together over an empty line; paragraphs do not.
    if (last?.kind === kind && kind !== 'h' && (kind !== 'p' || !gap)) last.lines.push(body);
    else out.push({ kind, lines: [body], ...(o ? { start: Number(o[1]) } : {}) });
    gap = false;
  }
  return out;
}
/** "a **b** c" becomes a, b (bold), c. */
export const bold = (s: string) => s.split(/\*\*(.+?)\*\*/).map((text, i) => ({ text, strong: i % 2 === 1 })).filter(x => x.text);

const TYPES: Record<string, string> = { opus: 'audio/ogg', ogg: 'audio/ogg', oga: 'audio/ogg', m4a: 'audio/mp4', mp3: 'audio/mpeg', wav: 'audio/wav', webm: 'audio/webm' };
/** Computers often give WhatsApp voice notes (.opus) and .m4a files no type, or the wrong one. */
export const audioType = (name: string, type: string) => TYPES[name.split('.').pop()!.toLowerCase()] ?? (type.startsWith('audio/') ? type : '');
