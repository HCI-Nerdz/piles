import { onCleanup, onMount } from 'solid-js';
import { PilesController, loadMockDoc } from '@hci-nerdz/piles-controller';
import { mountPilesApp } from '@hci-nerdz/piles-web-vanilla';
import { loadFixtureMessages } from '../../lib/fixtures';

export interface PilesDemoProps {
  providerChrome?: boolean;
}

export default function PilesDemo(props: PilesDemoProps) {
  let host: HTMLDivElement | undefined;

  onMount(() => {
    if (!host) return;
    const controller = new PilesController(loadMockDoc(loadFixtureMessages()));
    const unmount = mountPilesApp({
      root: host,
      controller,
      providerChrome: props.providerChrome ?? false,
    });
    onCleanup(unmount);
  });

  return <div class="demo-stage" ref={host} />;
}
