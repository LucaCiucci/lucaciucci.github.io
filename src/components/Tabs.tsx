import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import './tabs.css';

export type Props = {
  labels: string[];
  children: ReactNode;
  'aria-label': string;
};

/** Each direct child of the content slot is a panel, in labels order. */
export default function Tabs({ labels = [], children, 'aria-label': ariaLabel }: Props) {
  const [selected, setSelected] = useState(0);
  const [ready, setReady] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  useEffect(() => {
    // Astro serializes MDX children into an astro-slot inside a React island.
    const container = content.current?.querySelector(':scope > astro-slot, :scope > astro-static-slot') ?? content.current;
    const panels = Array.from(container?.children ?? []) as HTMLElement[];
    if (!labels.length || panels.length !== labels.length) {
      console.error(`Tabs: expected ${labels.length} panels, found ${panels.length}.`);
      setReady(false);
      return;
    }
    panels.forEach((panel, index) => {
      panel.id = `${id}-panel-${index}`;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', `${id}-tab-${index}`);
      panel.tabIndex = 0;
      panel.hidden = index !== selected;
    });
    setReady(true);
    return () => {
      panels.forEach((panel) => { panel.hidden = false; });
    };
  }, [id, labels.length, selected]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % labels.length; break;
      case 'ArrowLeft': next = (index - 1 + labels.length) % labels.length; break;
      case 'Home': next = 0; break;
      case 'End': next = labels.length - 1; break;
      default: return;
    }
    event.preventDefault();
    setSelected(next);
    buttons.current[next]?.focus();
  }

  return (
    <div className="tabs">
      {ready && <div className="tabs__list" role="tablist" aria-label={ariaLabel}>
        {labels.map((label, index) => <button
          key={index}
          ref={(button) => { buttons.current[index] = button; }}
          className="tabs__tab"
          type="button"
          role="tab"
          id={`${id}-tab-${index}`}
          aria-controls={`${id}-panel-${index}`}
          aria-selected={selected === index}
          tabIndex={selected === index ? 0 : -1}
          onClick={() => setSelected(index)}
          onKeyDown={(event) => onKeyDown(event, index)}
        >{label}</button>)}
      </div>}
      <div ref={content} className="tabs__panels">{children}</div>
    </div>
  );
}
