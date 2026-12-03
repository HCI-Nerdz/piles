import { onCleanup, onMount } from 'solid-js';
import type { PilesController } from '@hci-nerdz/piles-controller';
import { mountPilesApp } from '@hci-nerdz/piles-web-vanilla';

export interface PilesAppProps {
  controller: PilesController;
  providerChrome?: boolean;
}

/** Solid wrapper — mounts vanilla renderer on a host div. */
export function PilesApp(props: PilesAppProps) {
  let host: HTMLDivElement | undefined;

  onMount(() => {
    if (!host) return;
    const unmount = mountPilesApp({
      root: host,
      controller: props.controller,
      providerChrome: props.providerChrome,
    });
    onCleanup(unmount);
  });

  return <div class="piles-solid-host" ref={host} />;
}

export { PilesController, loadMockDoc } from '@hci-nerdz/piles-controller';
export type { PilesState } from '@hci-nerdz/piles-controller';
