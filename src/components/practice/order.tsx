import { useOrderDrag } from '@/lib/use-order-drag';

/** Paragraphs the student drags into order. Practice and the full mocks use it. */
export function OrderList({ items, onChange }: { items: { id: string; text: string }[]; onChange: (ids: string[]) => void }) {
  const d = useOrderDrag(items.map(x => x.id), onChange);
  return <><div className="reorder-list" role="group" aria-label="Paragraphs to put in order">{d.dom.map(id => <div className="reorder-item drag" key={id} {...d.item(id)}><b>{d.place(id) + 1}</b><span>{items.find(x => x.id === id)?.text}</span>
    <button {...d.handle(id)}><svg viewBox="0 0 16 24" width="16" height="24" fill="currentColor" aria-hidden="true">{[5, 12, 19].flatMap(y => [4, 12].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" />))}</svg></button></div>)}</div>
    <p className="sr-only" role="status">{d.said}</p></>;
}
