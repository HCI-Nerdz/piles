import type { MessagePreview } from '@hci-nerdz/piles-core';
import { createMessage } from '@hci-nerdz/piles-core';
import mockRaw from '../../../../fixtures/mock-mailbox.json';

export function loadFixtureMessages(): MessagePreview[] {
  return (mockRaw as MessagePreview[]).map((m) =>
    createMessage({
      ...m,
      canvas: m.canvas,
      lifecycle: m.lifecycle,
    }),
  );
}
