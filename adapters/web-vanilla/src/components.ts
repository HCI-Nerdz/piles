import type { MessagePreview, Pile, Sentiment, TrayTab, Urgency } from '@hci-nerdz/piles-core';
import { SENTIMENT_COLORS, SENTIMENT_LABELS } from '@hci-nerdz/piles-core';

export function sentimentBadgeEl(sentiment: Sentiment): HTMLElement {
  const el = document.createElement('span');
  el.className = 'piles-sentiment-badge';
  el.textContent = SENTIMENT_LABELS[sentiment];
  el.style.background = SENTIMENT_COLORS[sentiment];
  return el;
}

export function urgencyClasses(urgency: Urgency): string[] {
  if (urgency === 'now') return ['is-urgent-now'];
  if (urgency === 'soon') return ['is-urgent-soon'];
  return [];
}

export interface PreviewCardOptions {
  message: MessagePreview;
  selected?: boolean;
  onOpen?: (id: string) => void;
  draggable?: boolean;
  onDragEnd?: (id: string, x: number, y: number) => void;
}

export function messagePreviewCardEl(opts: PreviewCardOptions): HTMLElement {
  const { message: m } = opts;
  const card = document.createElement('article');
  card.className = [
    'piles-preview-card',
    m.lifecycle === 'sorted' ? 'is-sorted' : '',
    m.important ? 'is-important' : '',
    opts.selected ? 'is-selected' : '',
    ...urgencyClasses(m.urgency),
  ]
    .filter(Boolean)
    .join(' ');
  card.dataset.messageId = m.id;
  card.style.borderColor = SENTIMENT_COLORS[m.sentiment];
  card.style.left = `${m.canvas.x}px`;
  card.style.top = `${m.canvas.y}px`;
  card.style.transform = `rotate(${m.canvas.rotation}deg)`;
  card.style.zIndex = String(m.canvas.zIndex);

  const header = document.createElement('div');
  header.className = 'piles-preview-header';
  const sender = document.createElement('span');
  sender.className = 'piles-preview-sender';
  sender.textContent = m.sender.name;
  header.append(sender, sentimentBadgeEl(m.sentiment));

  const subject = document.createElement('div');
  subject.className = 'piles-preview-subject';
  subject.textContent = m.subject;

  const snippet = document.createElement('div');
  snippet.className = 'piles-preview-snippet';
  snippet.textContent = m.previewText;

  card.append(header, subject, snippet);

  card.addEventListener('click', (e) => {
    e.stopPropagation();
    opts.onOpen?.(m.id);
  });

  if (opts.draggable) {
    let startX = 0;
    let startY = 0;
    let originX = m.canvas.x;
    let originY = m.canvas.y;

    card.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      startX = e.clientX;
      startY = e.clientY;
      originX = m.canvas.x;
      originY = m.canvas.y;
      card.setPointerCapture(e.pointerId);
      card.style.cursor = 'grabbing';
    });

    card.addEventListener('pointermove', (e) => {
      if (!card.hasPointerCapture(e.pointerId)) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      card.style.left = `${originX + dx}px`;
      card.style.top = `${originY + dy}px`;
    });

    card.addEventListener('pointerup', (e) => {
      if (!card.hasPointerCapture(e.pointerId)) return;
      card.releasePointerCapture(e.pointerId);
      card.style.cursor = 'grab';
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      opts.onDragEnd?.(m.id, originX + dx, originY + dy);
    });
  }

  return card;
}

export interface PileStackOptions {
  pile: Pile;
  messages: MessagePreview[];
  onExpand?: (pileId: string) => void;
}

export function pileStackEl(opts: PileStackOptions): HTMLElement {
  const stack = document.createElement('div');
  stack.className = 'piles-pile-stack';
  stack.style.left = `${120 + (opts.pile.id.length % 5) * 140}px`;
  stack.style.top = `${380 + (opts.pile.id.length % 3) * 40}px`;

  const visible = opts.messages.slice(-10);
  visible.forEach((m, i) => {
    const card = messagePreviewCardEl({ message: m });
    card.style.left = `${i * 4}px`;
    card.style.top = `${i * 3}px`;
    card.style.transform = `rotate(${(i % 5 - 2) * 1.2}deg)`;
    card.style.zIndex = String(i + 1);
    stack.append(card);
  });

  const cover = document.createElement('div');
  cover.className = 'piles-pile-cover';
  if (opts.pile.logoUrl) {
    const img = document.createElement('img');
    img.src = opts.pile.logoUrl;
    img.alt = opts.pile.label;
    img.width = 32;
    img.height = 32;
    cover.append(img);
  }
  const label = document.createElement('div');
  label.textContent = opts.pile.label;
  cover.append(label);

  const count = document.createElement('span');
  count.className = 'piles-pile-count';
  count.textContent = String(opts.messages.length);

  stack.append(cover, count);
  stack.addEventListener('click', () => opts.onExpand?.(opts.pile.id));
  return stack;
}

export interface CanvasSurfaceOptions {
  messages: MessagePreview[];
  piles: Pile[];
  pileMessages: (pileId: string) => MessagePreview[];
  selectedId?: string | null;
  onOpen: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onSelect: (id: string) => void;
  onExpandPile: (pileId: string) => void;
}

export function canvasSurfaceEl(opts: CanvasSurfaceOptions): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'piles-canvas-wrap';

  const surface = document.createElement('div');
  surface.className = 'piles-canvas-surface';

  for (const m of opts.messages) {
    surface.append(
      messagePreviewCardEl({
        message: m,
        selected: m.id === opts.selectedId,
        draggable: true,
        onOpen: opts.onOpen,
        onDragEnd: opts.onMove,
      }),
    );
    surface.addEventListener('click', () => opts.onSelect(m.id));
  }

  for (const pile of opts.piles) {
    const msgs = opts.pileMessages(pile.id);
    if (msgs.length === 0) continue;
    surface.append(
      pileStackEl({
        pile,
        messages: msgs,
        onExpand: opts.onExpandPile,
      }),
    );
  }

  wrap.append(surface);
  return wrap;
}

export function gridLayoutEl(
  messages: MessagePreview[],
  opts: Pick<PreviewCardOptions, 'onOpen' | 'selected'> & { selectedId?: string | null },
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'piles-grid-wrap';
  const grid = document.createElement('div');
  grid.className = 'piles-grid';
  for (const m of messages) {
    const card = messagePreviewCardEl({
      message: m,
      selected: m.id === opts.selectedId,
      onOpen: opts.onOpen,
    });
    grid.append(card);
  }
  wrap.append(grid);
  return wrap;
}

export interface TabTrayOptions {
  tabs: TrayTab[];
  selectedId?: string | null;
  onSelect: (messageId: string) => void;
  onDismiss: (tabId: string) => void;
}

export function tabTrayEl(opts: TabTrayOptions): HTMLElement {
  const tray = document.createElement('aside');
  tray.className = 'piles-tray';
  const heading = document.createElement('strong');
  heading.textContent = 'Active';
  heading.style.fontSize = '0.75rem';
  heading.style.color = 'var(--piles-muted)';
  tray.append(heading);

  if (opts.tabs.length === 0) {
    const empty = document.createElement('p');
    empty.textContent = 'Open a message to add it here.';
    empty.style.fontSize = '0.75rem';
    empty.style.color = 'var(--piles-muted)';
    tray.append(empty);
  }

  for (const tab of opts.tabs) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `piles-tray-tab${tab.messageId === opts.selectedId ? ' is-active' : ''}`;
    const label = document.createElement('span');
    label.textContent = tab.label;
    const kind = document.createElement('small');
    kind.textContent = tab.kind;
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'piles-tray-dismiss';
    dismiss.textContent = '×';
    dismiss.addEventListener('click', (e) => {
      e.stopPropagation();
      opts.onDismiss(tab.id);
    });
    btn.append(label, dismiss, kind);
    btn.addEventListener('click', () => opts.onSelect(tab.messageId));
    tray.append(btn);
  }
  return tray;
}

export function layoutModeToggleEl(
  mode: 'canvas' | 'grid',
  onChange: (mode: 'canvas' | 'grid') => void,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'piles-layout-toggle';
  for (const m of ['canvas', 'grid'] as const) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = m === 'canvas' ? 'Canvas' : 'Grid';
    btn.className = m === mode ? 'is-active' : '';
    btn.addEventListener('click', () => onChange(m));
    wrap.append(btn);
  }
  return wrap;
}

export function searchBarEl(
  simple: string,
  onSimple: (q: string) => void,
  onToggleAdvanced: () => void,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'piles-search';
  const input = document.createElement('input');
  input.type = 'search';
  input.placeholder = 'Search mail…';
  input.value = simple;
  input.addEventListener('input', () => onSimple(input.value));
  const adv = document.createElement('button');
  adv.type = 'button';
  adv.textContent = 'Advanced';
  adv.addEventListener('click', onToggleAdvanced);
  wrap.append(input, adv);
  return wrap;
}

export function advancedSearchPanelEl(query: string, onQuery: (q: string) => void): HTMLElement {
  const panel = document.createElement('div');
  panel.className = 'piles-advanced-panel';
  panel.innerHTML = `<strong>Advanced search</strong> — use <code>from:*@github.com</code> <code>subject:*APY*</code> <code>sentiment:bad</code>`;
  const input = document.createElement('input');
  input.type = 'text';
  input.style.width = '100%';
  input.style.marginTop = '0.35rem';
  input.value = query;
  input.placeholder = 'from:*@chase.com subject:*APY*';
  input.addEventListener('input', () => onQuery(input.value));
  panel.append(input);
  return panel;
}

export function sentimentLegendEl(): HTMLElement {
  const legend = document.createElement('div');
  legend.className = 'piles-legend';
  const items: [Sentiment, string][] = [
    ['good', 'Good'],
    ['mostly_good', 'Mostly Good'],
    ['neutral', 'Neutral'],
    ['mostly_bad', 'Mostly Bad'],
    ['bad', 'Bad'],
  ];
  for (const [key, label] of items) {
    const span = document.createElement('span');
    const swatch = document.createElement('i');
    swatch.style.background = SENTIMENT_COLORS[key];
    span.append(swatch, document.createTextNode(label));
    legend.append(span);
  }
  return legend;
}

export function providerChromeShellEl(content: HTMLElement, title = 'Mail'): HTMLElement {
  const shell = document.createElement('div');
  shell.className = 'piles-provider-shell';
  const top = document.createElement('header');
  top.className = 'piles-provider-top';
  top.innerHTML = `<strong>${title}</strong><span style="color:var(--piles-muted);font-size:0.82rem">Search mail</span>`;
  const split = document.createElement('div');
  split.className = 'piles-provider-split';
  const nav = document.createElement('nav');
  nav.className = 'piles-provider-nav';
  nav.innerHTML = `<b>Compose</b><span class="is-on">Inbox</span><span>Starred</span><span>Sent</span><span>Drafts</span>`;
  split.append(nav, content);
  shell.append(top, split);
  return shell;
}

export function messageViewEl(m: MessagePreview): HTMLElement {
  const view = document.createElement('article');
  view.className = 'piles-message-view';
  view.innerHTML = `<h2>${escapeHtml(m.subject)}</h2><div class="meta">${escapeHtml(m.sender.name)} · ${escapeHtml(m.sender.domain)}</div>`;
  const body = document.createElement('pre');
  body.style.whiteSpace = 'pre-wrap';
  body.style.fontFamily = 'inherit';
  body.textContent = m.bodyText ?? m.previewText;
  view.append(body, sentimentBadgeEl(m.sentiment));
  return view;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function canvasMinimapEl(
  messages: MessagePreview[],
  onJump: (id: string) => void,
): HTMLElement {
  const map = document.createElement('div');
  map.className = 'piles-minimap';
  const maxX = Math.max(...messages.map((m) => m.canvas.x), 1);
  const maxY = Math.max(...messages.map((m) => m.canvas.y), 1);
  for (const m of messages) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'piles-minimap-dot';
    dot.style.left = `${(m.canvas.x / maxX) * 90 + 5}%`;
    dot.style.top = `${(m.canvas.y / maxY) * 80 + 10}%`;
    dot.title = m.subject;
    dot.addEventListener('click', () => onJump(m.id));
    map.append(dot);
  }
  return map;
}
