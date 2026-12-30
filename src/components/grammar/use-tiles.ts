'use client';
import { useEffect, useRef } from 'react';

/** Moves tiles by drag, for a mouse or a finger. A place that takes tiles has `data-drop="name"`. A tap or the Enter key is an ordinary click. */
export function useTiles(onDrop: (tile: number, place: string) => void) {
  const drop = useRef(onDrop), dragged = useRef(false), stop = useRef(() => {});
  drop.current = onDrop;
  useEffect(() => () => stop.current(), []);
  const down = (tile: number) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button) return;
    stop.current(); dragged.current = false;
    const el = e.currentTarget, id = e.pointerId, x = e.clientX, y = e.clientY; let over: Element | null = null;
    const at = (m: PointerEvent) => { el.style.pointerEvents = 'none'; const p = document.elementFromPoint(m.clientX, m.clientY)?.closest('[data-drop]') ?? null; el.style.pointerEvents = ''; return p; };
    const light = (p: Element | null) => { if (p !== over) { over?.removeAttribute('data-over'); p?.setAttribute('data-over', ''); over = p; } };
    const move = (m: PointerEvent) => {
      if (m.pointerId !== id || (!dragged.current && Math.hypot(m.clientX - x, m.clientY - y) < 7)) return;
      dragged.current = true; el.dataset.held = ''; el.style.transform = `translate(${m.clientX - x}px,${m.clientY - y}px) rotate(-3deg) scale(1.06)`; light(at(m));
    };
    const end = (m: PointerEvent) => { if (m.pointerId !== id) return; const p = dragged.current && m.type === 'pointerup' ? at(m) : null; stop.current(); if (p) drop.current(tile, p.getAttribute('data-drop')!); };
    stop.current = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); light(null); el.style.transform = ''; delete el.dataset.held; stop.current = () => {}; };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  };
  /** Props for one tile button. The click that follows a drag is not a tap. */
  return (tile: number, tap: () => void) => ({ type: 'button' as const, onPointerDown: down(tile), onClick: (e: React.MouseEvent) => { if (dragged.current && e.detail) { dragged.current = false; return; } tap(); } });
}
