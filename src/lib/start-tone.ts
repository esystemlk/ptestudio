/**
 * The "start speaking now" beep. It goes out through two players at once (Web Audio and an <audio> element),
 * because a browser can silence either one without reporting an error. The same file is used on smartlabs.lk and PTE Studio.
 */
let ctx: AudioContext | null = null, player: HTMLAudioElement | null = null, tone = '';

const wav = (hz: number, seconds: number) => {
  const rate = 8000, n = Math.round(rate * seconds), bytes = new Uint8Array(44 + n), view = new DataView(bytes.buffer);
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + n, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate, true); view.setUint16(32, 1, true); view.setUint16(34, 8, true); text(36, 'data'); view.setUint32(40, n, true);
  for (let i = 0; i < n; i++) bytes[44 + i] = 128 + Math.round(64 * Math.min(1, i / 80, (n - i) / 80) * Math.sin((2 * Math.PI * hz * i) / rate)); // soft edges, so it does not click
  return `data:audio/wav;base64,${btoa(String.fromCharCode(...bytes))}`;
};

/** Call inside a tap: browsers only allow later sound from players that a tap has started. */
export function wakeTone() {
  try {
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioContext();
      // Far too quiet to hear, but it stops headphones and speakers from sleeping during a silent preparation and swallowing the beep.
      const hum = ctx.createOscillator(), quiet = ctx.createGain(); quiet.gain.value = 0.0001; hum.connect(quiet); quiet.connect(ctx.destination); hum.start();
    }
    void ctx.resume().catch(() => {});
  } catch { /* no Web Audio: the other player still beeps */ }
  if (!player) { player = new Audio(wav(0, 0.05)); void player.play().catch(() => {}); }
}

/** Resolves when the beep is over. A beep that cannot play never holds up the question. */
export async function startTone() {
  wakeTone();
  const a = player!, limit = new Promise<void>(r => setTimeout(r, 900));
  const viaElement = new Promise<void>(r => { a.onended = a.onerror = () => r(); a.src = tone ||= wav(1320, 0.4); a.play().catch(() => r()); });
  const viaContext = new Promise<void>(r => {
    try {
      const o = ctx!.createOscillator(), g = ctx!.createGain(); g.gain.value = 0.5; o.frequency.value = 880; o.connect(g); g.connect(ctx!.destination);
      o.onended = () => r(); o.start(); o.stop(ctx!.currentTime + 0.4);
    } catch { r(); }
  });
  await Promise.race([limit, Promise.all([viaElement, viaContext])]);
}

/** Call when the student leaves the mock. */
export function closeTone() { player?.pause(); player = null; void ctx?.close().catch(() => {}); ctx = null; }
