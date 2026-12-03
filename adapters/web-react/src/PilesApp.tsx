'use client';

import { useEffect, useRef } from 'react';
import type { PilesController } from '@hci-nerdz/piles-controller';
import { mountPilesApp } from '@hci-nerdz/piles-web-vanilla';

export interface PilesAppProps {
  controller: PilesController;
  providerChrome?: boolean;
}

export function PilesApp({ controller, providerChrome }: PilesAppProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    return mountPilesApp({ root: host, controller, providerChrome });
  }, [controller, providerChrome]);

  return <div className="piles-react-host" ref={hostRef} />;
}

export { PilesController, loadMockDoc } from '@hci-nerdz/piles-controller';
export type { PilesState } from '@hci-nerdz/piles-controller';
