'use client';

import { useMemo } from 'react';
import { PilesApp, PilesController, loadMockDoc } from '@hci-nerdz/piles-web-react';
import type { MessagePreview } from '@hci-nerdz/piles-core';
import { createMessage } from '@hci-nerdz/piles-core';
import mockRaw from '../../../fixtures/mock-mailbox.json';

export function PilesClient() {
  const controller = useMemo(() => {
    const messages = (mockRaw as MessagePreview[]).map((m) =>
      createMessage({ ...m, canvas: m.canvas, lifecycle: m.lifecycle }),
    );
    return new PilesController(loadMockDoc(messages));
  }, []);

  return <PilesApp controller={controller} />;
}
