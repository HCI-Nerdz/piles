/** Sentiment axis for glanceable good/bad signals. */
export type Sentiment = 'good' | 'mostly_good' | 'neutral' | 'mostly_bad' | 'bad';

/** Urgency is independent of sentiment (attorney reply can be good + urgent). */
export type Urgency = 'none' | 'soon' | 'now';

export type LayoutMode = 'canvas' | 'grid';

export type Lifecycle = 'landing' | 'sorted' | 'archived';

export interface Sender {
  name: string;
  domain: string;
  username?: string;
  logoUrl?: string;
}

export interface CanvasPosition {
  x: number;
  y: number;
  rotation: number;
  zIndex: number;
}

export interface MessagePreview {
  id: string;
  sender: Sender;
  subject: string;
  previewText: string;
  bodyText?: string;
  receivedAt: string;
  sentiment: Sentiment;
  urgency: Urgency;
  important: boolean;
  canvas: CanvasPosition;
  lifecycle: Lifecycle;
  pileId?: string;
  landedAt?: string;
  sortedAt?: string;
}

export interface Pile {
  id: string;
  label: string;
  domain: string;
  logoUrl?: string;
  messageIds: string[];
  coverMessageId?: string;
}

export interface TrayTab {
  id: string;
  messageId: string;
  kind: 'open' | 'draft';
  label: string;
}

export interface UrgencyOverride {
  match: { domain?: string; username?: string; senderName?: string };
  urgency: Urgency;
  important?: boolean;
}

export interface PilesConfig {
  landingSortAfterMs: number;
  greyFadeAfterMs: number;
  canvasRemoveAfterMs: number;
  urgencyOverrides: UrgencyOverride[];
}

export interface CanvasDoc {
  id: string;
  title: string;
  parentPileId?: string;
  messages: MessagePreview[];
  piles: Pile[];
}

export const DEFAULT_CONFIG: PilesConfig = {
  landingSortAfterMs: 30 * 60 * 1000,
  greyFadeAfterMs: 10 * 60 * 60 * 1000,
  canvasRemoveAfterMs: 10 * 60 * 60 * 1000,
  urgencyOverrides: [],
};

export const SENTIMENT_LABELS: Record<Sentiment, string> = {
  good: 'Good',
  mostly_good: 'Mostly Good',
  neutral: 'Neutral',
  mostly_bad: 'Mostly Bad',
  bad: 'Bad',
};

export const SENTIMENT_COLORS: Record<Sentiment, string> = {
  good: '#22c55e',
  mostly_good: '#3b82f6',
  neutral: '#94a3b8',
  mostly_bad: '#eab308',
  bad: '#ef4444',
};

/** Derive pile id from sender domain / platform. */
export function pileIdForSender(sender: Sender): string {
  const domain = sender.domain.toLowerCase();
  const platformMap: Record<string, string> = {
    'github.com': 'pile-github',
    'notifications.github.com': 'pile-github',
    'google.com': 'pile-google',
    'accounts.google.com': 'pile-google',
  };
  return platformMap[domain] ?? `pile-${domain.replace(/\./g, '-')}`;
}

export function pileLabelForDomain(domain: string): string {
  const labels: Record<string, string> = {
    'github.com': 'GitHub',
    'notifications.github.com': 'GitHub',
    'chase.com': 'Chase Bank',
    'wellsfargo.com': 'Wells Fargo',
    'google.com': 'Google',
    'accounts.google.com': 'Google',
  };
  return labels[domain.toLowerCase()] ?? domain;
}

export function createMessage(input: Omit<MessagePreview, 'canvas' | 'lifecycle'> & {
  canvas?: Partial<CanvasPosition>;
  lifecycle?: Lifecycle;
}): MessagePreview {
  return {
    ...input,
    lifecycle: input.lifecycle ?? 'landing',
    canvas: {
      x: input.canvas?.x ?? 0,
      y: input.canvas?.y ?? 0,
      rotation: input.canvas?.rotation ?? 0,
      zIndex: input.canvas?.zIndex ?? 1,
    },
  };
}

export function serializeDoc(doc: CanvasDoc): string {
  return JSON.stringify(doc, null, 2);
}

export function parseDoc(json: string): CanvasDoc {
  return JSON.parse(json) as CanvasDoc;
}
