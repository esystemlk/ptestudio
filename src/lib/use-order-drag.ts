'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Takes one item out of the list and puts it back at another place. */
export const moved = <T,>(list: T[], from: number, to: number) => { const a = [...list]; a.splice(to, 0, ...a.splice(from, 1)); return a; };

interface Drag { id: string; dom: string[]; order: string[]; grab: number; y: number; frame: number }

/**
 * Drag and drop for one list. A mouse can take the whole box; a finger takes the handle, so the page can still scroll.
 * On a keyboard the handle moves the box with the up and down arrow keys. PTE Studio and smartlabs.lk have the same file.
 * The list needs `display: flex; flex-direction: column; position: relative`.
 */
export function useOrderDrag(ids: string[], onChange: (ids: string[]) => void) {
  const els = useRef(new Map<string, HTMLElement>()), tops = useRef(new Map<string, number>()), drag = useRef<Drag | null>(null), focus = useRef(''), change = useRef(onChange), stop = useRef(() => {});
  change.current = onChange;
  const [, draw] = useState(0), [said, setSaid] = useState('');
  const order = drag.current?.order ?? ids, dom = drag.current?.dom ?? ids; // while dragging, the page keeps its elements in place and only CSS `order` changes: moving the touched element would end the touch
  useEffect(() => () => stop.current(), []);

  const place = () => {
    const d = drag.current, el = d && els.current.get(d.id); if (!d || !el) return;
    el.style.transform = ''; el.style.transform = `translateY(${d.y - d.grab - el.getBoundingClientRect().top}px)`;
  };
  // The other boxes slide to their new place.
  useLayoutEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    els.current.forEach((el, id) => {
      const top = el.offsetTop, was = tops.current.get(id); tops.current.set(id, top);
      if (!still && was !== undefined && was !== top && id !== drag.current?.id) el.animate([{ transform: `translateY(${was - top}px)` }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
    });
    place();
    if (focus.current) { els.current.get(focus.current)?.querySelector<HTMLElement>('[data-handle]')?.focus(); focus.current = ''; }
  });

  const tell = (id: string, list: string[]) => setSaid(`Moved to place ${list.indexOf(id) + 1} of ${list.length}`);
  const step = () => {
    const d = drag.current, el = d && els.current.get(d.id); if (!d || !el) return;
    const edge = 90, by = d.y < edge ? -9 : d.y > innerHeight - edge ? 9 : 0; // near the edge of the screen the page scrolls
    if (by) scrollBy({ top: by, behavior: 'instant' });
    place();
    const middle = d.y - d.grab + el.offsetHeight / 2, base = el.offsetParent!.getBoundingClientRect().top;
    const centre = (i: number) => { const n = els.current.get(d.order[i]); return n ? base + n.offsetTop + n.offsetHeight / 2 : NaN; };
    const from = d.order.indexOf(d.id); let to = from;
    while (to < d.order.length - 1 && middle > centre(to + 1)) to++;
    if (to === from) while (to > 0 && middle < centre(to - 1)) to--;
    if (to !== from) { d.order = moved(d.order, from, to); draw(n => n + 1); }
    d.frame = requestAnimationFrame(step);
  };
  const down = (id: string) => (e: React.PointerEvent) => {
    if (drag.current || e.button || (e.pointerType !== 'mouse' && !(e.target as Element).closest('[data-handle]'))) return;
    const pointer = e.pointerId, start = [...ids];
    drag.current = { id, dom: start, order: start, grab: e.clientY - els.current.get(id)!.getBoundingClientRect().top, y: e.clientY, frame: requestAnimationFrame(step) };
    const go = (m: PointerEvent) => { if (m.pointerId === pointer && drag.current) drag.current.y = m.clientY; };
    const end = (m?: PointerEvent) => {
      if (m && m.pointerId !== pointer) return;
      const d = drag.current; removeEventListener('pointermove', go); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); stop.current = () => {};
      if (!d) return;
      if (m?.type === 'pointerup') { cancelAnimationFrame(d.frame); d.y = m.clientY; step(); } // a very quick drag can end before the first frame
      cancelAnimationFrame(d.frame); drag.current = null;
      const el = els.current.get(id); if (el) el.style.transform = '';
      if (m?.type === 'pointerup' && d.order.some((x, i) => x !== start[i])) { tell(id, d.order); change.current(d.order); }
      if (m) draw(n => n + 1);
    };
    addEventListener('pointermove', go); addEventListener('pointerup', end); addEventListener('pointercancel', end); stop.current = () => end();
    draw(n => n + 1);
  };
  return {
    dom, said, place: (id: string) => order.indexOf(id),
    item: (id: string) => ({ ref: (el: HTMLElement | null) => { if (el) els.current.set(id, el); else { els.current.delete(id); tops.current.delete(id); } }, style: { order: order.indexOf(id) }, 'data-dragging': drag.current?.id === id || undefined, onPointerDown: down(id) }),
    handle: (id: string) => ({ type: 'button' as const, 'data-handle': true, 'aria-label': `Paragraph ${order.indexOf(id) + 1} of ${ids.length}. Drag it, or press the up and down arrow keys to move it`,
      onKeyDown: (e: React.KeyboardEvent) => { const from = ids.indexOf(id), to = from + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0); if (to === from) return; e.preventDefault(); if (to < 0 || to >= ids.length) return; focus.current = id; const next = moved(ids, from, to); tell(id, next); onChange(next); } }),
  };
}
