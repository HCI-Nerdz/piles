import type {
  CanvasDoc,
  CanvasPosition,
  LayoutMode,
  MessagePreview,
  Pile,
  PilesConfig,
  TrayTab,
  UrgencyOverride,
} from '@hci-nerdz/piles-core';
import { DEFAULT_CONFIG, pileIdForSender, pileLabelForDomain } from '@hci-nerdz/piles-core';

export interface PilesState {
  doc: CanvasDoc;
  config: PilesConfig;
  layoutMode: LayoutMode;
  tray: TrayTab[];
  selectedMessageId: string | null;
  expandedPileId: string | null;
  nestedCanvas: CanvasDoc | null;
  simpleQuery: string;
  advancedQuery: string;
  showAdvancedSearch: boolean;
  now: string;
}

export type PilesAction =
  | { type: 'tick'; now?: string }
  | { type: 'setLayoutMode'; mode: LayoutMode }
  | { type: 'openMessage'; messageId: string }
  | { type: 'dismissTab'; tabId: string }
  | { type: 'selectMessage'; messageId: string | null }
  | { type: 'moveMessage'; messageId: string; canvas: Partial<CanvasPosition> }
  | { type: 'bringToFront'; messageId: string }
  | { type: 'expandPile'; pileId: string }
  | { type: 'closeNestedCanvas' }
  | { type: 'setSimpleQuery'; query: string }
  | { type: 'setAdvancedQuery'; query: string }
  | { type: 'toggleAdvancedSearch' }
  | { type: 'sortMessageNow'; messageId: string }
  | { type: 'setUrgencyOverrides'; overrides: UrgencyOverride[] };

export function createInitialState(
  doc: CanvasDoc,
  config: PilesConfig = DEFAULT_CONFIG,
): PilesState {
  return {
    doc: ensurePiles(doc),
    config,
    layoutMode: 'canvas',
    tray: [],
    selectedMessageId: null,
    expandedPileId: null,
    nestedCanvas: null,
    simpleQuery: '',
    advancedQuery: '',
    showAdvancedSearch: false,
    now: new Date().toISOString(),
  };
}

function ensurePiles(doc: CanvasDoc): CanvasDoc {
  const pileMap = new Map<string, Pile>();
  for (const pile of doc.piles) {
    pileMap.set(pile.id, { ...pile, messageIds: [...pile.messageIds] });
  }
  for (const msg of doc.messages) {
    if (msg.pileId && !pileMap.has(msg.pileId)) {
      pileMap.set(msg.pileId, {
        id: msg.pileId,
        label: pileLabelForDomain(msg.sender.domain),
        domain: msg.sender.domain,
        logoUrl: msg.sender.logoUrl,
        messageIds: [],
      });
    }
    if (msg.pileId) {
      const pile = pileMap.get(msg.pileId)!;
      if (!pile.messageIds.includes(msg.id)) {
        pile.messageIds.push(msg.id);
      }
      pile.coverMessageId = msg.id;
    }
  }
  return { ...doc, piles: [...pileMap.values()] };
}

function applyUrgencyOverrides(msg: MessagePreview, overrides: UrgencyOverride[]): MessagePreview {
  for (const rule of overrides) {
    const m = rule.match;
    if (m.domain && msg.sender.domain.toLowerCase() !== m.domain.toLowerCase()) continue;
    if (m.username && msg.sender.username?.toLowerCase() !== m.username.toLowerCase()) continue;
    if (m.senderName && msg.sender.name.toLowerCase() !== m.senderName.toLowerCase()) continue;
    return {
      ...msg,
      urgency: rule.urgency,
      important: rule.important ?? msg.important,
    };
  }
  return msg;
}

function sortIntoPile(doc: CanvasDoc, messageId: string, now: string): CanvasDoc {
  const messages = doc.messages.map((m) => {
    if (m.id !== messageId) return m;
    const pileId = m.pileId ?? pileIdForSender(m.sender);
    return {
      ...m,
      lifecycle: 'sorted' as const,
      pileId,
      sortedAt: now,
    };
  });
  return ensurePiles({ ...doc, messages });
}

function tickLifecycle(state: PilesState): PilesState {
  const nowMs = Date.parse(state.now);
  let doc = state.doc;

  for (const msg of doc.messages) {
    if (msg.lifecycle !== 'landing') continue;
    const landedAt = msg.landedAt ?? msg.receivedAt;
    const age = nowMs - Date.parse(landedAt);
    if (age >= state.config.landingSortAfterMs) {
      doc = sortIntoPile(doc, msg.id, state.now);
    }
  }

  const messages = doc.messages.map((m) => {
    if (m.lifecycle === 'archived') return m;
    const ref = m.sortedAt ?? m.landedAt ?? m.receivedAt;
    const age = nowMs - Date.parse(ref);
    if (m.lifecycle === 'sorted' && age >= state.config.canvasRemoveAfterMs) {
      return { ...m, lifecycle: 'archived' as const };
    }
    return m;
  });

  return { ...state, doc: { ...doc, messages } };
}

function matchesGlob(text: string, pattern: string): boolean {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`, 'i').test(text);
}

function parseAdvancedQuery(query: string, msg: MessagePreview): boolean {
  if (!query.trim()) return true;
  const parts = query.trim().split(/\s+/);
  return parts.every((part) => {
    const colon = part.indexOf(':');
    if (colon === -1) {
      const hay = `${msg.sender.name} ${msg.subject} ${msg.previewText}`.toLowerCase();
      return hay.includes(part.toLowerCase());
    }
    const field = part.slice(0, colon).toLowerCase();
    const value = part.slice(colon + 1);
    switch (field) {
      case 'from':
        return matchesGlob(msg.sender.name, value) || matchesGlob(msg.sender.domain, value);
      case 'subject':
        return matchesGlob(msg.subject, value);
      case 'body':
        return matchesGlob(msg.previewText, value) || matchesGlob(msg.bodyText ?? '', value);
      case 'sentiment':
        return msg.sentiment === value.replace(/-/g, '_');
      case 'urgency':
        return msg.urgency === value;
      default:
        return true;
    }
  });
}

export function filterMessages(state: PilesState): MessagePreview[] {
  const q = state.simpleQuery.trim().toLowerCase();
  return state.doc.messages.filter((m) => {
    if (m.lifecycle === 'archived') return false;
    if (q) {
      const hay = `${m.sender.name} ${m.subject} ${m.previewText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (state.advancedQuery.trim()) {
      if (!parseAdvancedQuery(state.advancedQuery, m)) return false;
    }
    return true;
  });
}

export function landingMessages(state: PilesState): MessagePreview[] {
  return filterMessages(state).filter((m) => m.lifecycle === 'landing');
}

export function sortedMessages(state: PilesState): MessagePreview[] {
  return filterMessages(state).filter((m) => m.lifecycle === 'sorted');
}

export function pileMessages(state: PilesState, pileId: string): MessagePreview[] {
  const pile = state.doc.piles.find((p) => p.id === pileId);
  if (!pile) return [];
  return pile.messageIds
    .map((id) => state.doc.messages.find((m) => m.id === id))
    .filter((m): m is MessagePreview => !!m && m.lifecycle !== 'archived');
}

export function reducePiles(state: PilesState, action: PilesAction): PilesState {
  switch (action.type) {
    case 'tick': {
      const next = { ...state, now: action.now ?? new Date().toISOString() };
      return tickLifecycle(next);
    }
    case 'setLayoutMode':
      return { ...state, layoutMode: action.mode };
    case 'openMessage': {
      const msg = state.doc.messages.find((m) => m.id === action.messageId);
      if (!msg) return state;
      const existing = state.tray.find((t) => t.messageId === action.messageId);
      if (existing) {
        return { ...state, selectedMessageId: action.messageId };
      }
      const tab: TrayTab = {
        id: `tab-${action.messageId}`,
        messageId: action.messageId,
        kind: 'open',
        label: msg.subject.slice(0, 40),
      };
      return {
        ...state,
        tray: [...state.tray, tab],
        selectedMessageId: action.messageId,
      };
    }
    case 'dismissTab': {
      const tab = state.tray.find((t) => t.id === action.tabId);
      const tray = state.tray.filter((t) => t.id !== action.tabId);
      const selectedMessageId =
        state.selectedMessageId === tab?.messageId
          ? (tray.at(-1)?.messageId ?? null)
          : state.selectedMessageId;
      return { ...state, tray, selectedMessageId };
    }
    case 'selectMessage':
      return { ...state, selectedMessageId: action.messageId };
    case 'moveMessage': {
      const messages = state.doc.messages.map((m) =>
        m.id === action.messageId
          ? { ...m, canvas: { ...m.canvas, ...action.canvas } }
          : m,
      );
      return { ...state, doc: { ...state.doc, messages } };
    }
    case 'bringToFront': {
      const maxZ = Math.max(0, ...state.doc.messages.map((m) => m.canvas.zIndex));
      return reducePiles(state, {
        type: 'moveMessage',
        messageId: action.messageId,
        canvas: { zIndex: maxZ + 1 },
      });
    }
    case 'expandPile': {
      const msgs = pileMessages(state, action.pileId);
      const pile = state.doc.piles.find((p) => p.id === action.pileId);
      const nestedCanvas: CanvasDoc = {
        id: `nested-${action.pileId}`,
        title: pile?.label ?? action.pileId,
        parentPileId: action.pileId,
        messages: msgs,
        piles: [],
      };
      return {
        ...state,
        expandedPileId: action.pileId,
        nestedCanvas,
        selectedMessageId: null,
      };
    }
    case 'closeNestedCanvas':
      return { ...state, expandedPileId: null, nestedCanvas: null };
    case 'setSimpleQuery':
      return { ...state, simpleQuery: action.query };
    case 'setAdvancedQuery':
      return { ...state, advancedQuery: action.query };
    case 'toggleAdvancedSearch':
      return { ...state, showAdvancedSearch: !state.showAdvancedSearch };
    case 'sortMessageNow':
      return {
        ...state,
        doc: sortIntoPile(state.doc, action.messageId, state.now),
      };
    case 'setUrgencyOverrides': {
      const messages = state.doc.messages.map((m) =>
        applyUrgencyOverrides(m, action.overrides),
      );
      return {
        ...state,
        config: { ...state.config, urgencyOverrides: action.overrides },
        doc: { ...state.doc, messages },
      };
    }
    default:
      return state;
  }
}

type StateListener = (state: PilesState) => void;

export class PilesController {
  #state: PilesState;
  #listeners = new Set<StateListener>();

  constructor(doc: CanvasDoc, config?: PilesConfig) {
    this.#state = createInitialState(doc, config);
  }

  getState(): PilesState {
    return this.#state;
  }

  subscribe(listener: StateListener): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  dispatch(action: PilesAction): void {
    this.#state = reducePiles(this.#state, action);
    for (const listener of this.#listeners) {
      listener(this.#state);
    }
  }

  tick(now?: string): void {
    this.dispatch({ type: 'tick', now });
  }
}

export function loadMockDoc(messages: MessagePreview[]): CanvasDoc {
  return ensurePiles({
    id: 'inbox-main',
    title: 'Inbox',
    messages,
    piles: [],
  });
}
