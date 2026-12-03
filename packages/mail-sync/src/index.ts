import type { MessagePreview } from '@hci-nerdz/piles-core';
import { createMessage } from '@hci-nerdz/piles-core';
import { scoreHeuristic } from '@hci-nerdz/piles-sentiment';

export interface ImapConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  mailbox?: string;
}

export interface RawMailMessage {
  id: string;
  fromName: string;
  fromAddress: string;
  subject: string;
  previewText: string;
  bodyText?: string;
  receivedAt: string;
}

export interface MailSyncAdapter {
  connect(config: ImapConfig): Promise<void>;
  fetchRecent(limit?: number): Promise<RawMailMessage[]>;
  disconnect(): Promise<void>;
}

function parseAddress(fromAddress: string): { name: string; domain: string; username?: string } {
  const match = fromAddress.match(/<?([^@<>\s]+)@([^>\s]+)>?/);
  if (!match) return { name: fromAddress, domain: 'unknown' };
  return {
    name: fromAddress.replace(/<.*>/, '').trim() || match[1],
    domain: match[2],
    username: match[1],
  };
}

/** Map raw IMAP messages to Piles IR with heuristic sentiment. */
export function mapRawToPreviews(raw: RawMailMessage[], startIndex = 0): MessagePreview[] {
  return raw.map((r, i) => {
    const sender = parseAddress(r.fromAddress);
    sender.name = r.fromName || sender.name;
    const scored = scoreHeuristic({
      subject: r.subject,
      previewText: r.previewText,
      bodyText: r.bodyText,
      senderDomain: sender.domain,
      senderName: sender.name,
    });
    const col = (startIndex + i) % 3;
    const row = Math.floor((startIndex + i) / 3);
    return createMessage({
      id: r.id,
      sender,
      subject: r.subject,
      previewText: r.previewText,
      bodyText: r.bodyText,
      receivedAt: r.receivedAt,
      sentiment: scored.sentiment,
      urgency: scored.urgency,
      important: scored.important,
      landedAt: r.receivedAt,
      canvas: {
        x: 80 + col * 200 + (i % 2) * 20,
        y: 60 + row * 160 + (i % 3) * 12,
        rotation: ((i % 5) - 2) * 1.5,
        zIndex: i + 1,
      },
    });
  });
}

/** In-memory mock sync for demos and tests. */
export class MockMailSync implements MailSyncAdapter {
  constructor(private readonly messages: RawMailMessage[]) {}

  async connect(): Promise<void> {}

  async fetchRecent(limit = 50): Promise<RawMailMessage[]> {
    return this.messages.slice(0, limit);
  }

  async disconnect(): Promise<void> {}
}
