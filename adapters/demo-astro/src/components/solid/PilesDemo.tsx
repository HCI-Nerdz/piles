import { onCleanup, onMount } from 'solid-js';
import { PilesController, loadMockDoc } from '@hci-nerdz/piles-controller';
import { mountPilesApp } from '@hci-nerdz/piles-web-vanilla';
import { loadFixtureMessages } from '../../lib/fixtures';

export interface PilesDemoProps {
  providerChrome?: boolean;
}

type DeskTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (args: Record<string, unknown>) => string;
};

function registerDeskTools(controller: PilesController) {
  const mc = (
    document as Document & { modelContext?: { registerTool: (tool: DeskTool) => void } }
  ).modelContext;
  const flag = window as Window & { __pilesDeskTools?: boolean };
  if (!mc || flag.__pilesDeskTools) return;
  flag.__pilesDeskTools = true;

  mc.registerTool({
    name: 'list_messages',
    description:
      'List the mail notes on this Piles desk: sender, subject, sentiment, urgency, and whether the note is still loose or sorted into a pile.',
    inputSchema: { type: 'object', properties: {} },
    execute: () =>
      JSON.stringify(
        controller.getState().doc.messages.map((m) => ({
          id: m.id,
          sender: m.sender.name,
          subject: m.subject,
          sentiment: m.sentiment,
          urgency: m.urgency,
          lifecycle: m.lifecycle,
        })),
      ),
  });

  mc.registerTool({
    name: 'open_message',
    description: 'Open one mail note in the side tray by id. Other notes stay closed.',
    inputSchema: {
      type: 'object',
      properties: { messageId: { type: 'string' } },
      required: ['messageId'],
    },
    execute: ({ messageId }) => {
      const id = String(messageId ?? '');
      controller.dispatch({ type: 'openMessage', messageId: id });
      return JSON.stringify({ opened: id });
    },
  });

  mc.registerTool({
    name: 'set_layout',
    description: 'Switch the desk between canvas and grid.',
    inputSchema: {
      type: 'object',
      properties: { mode: { type: 'string', enum: ['canvas', 'grid'] } },
      required: ['mode'],
    },
    execute: ({ mode }) => {
      const next = mode === 'grid' ? 'grid' : 'canvas';
      controller.dispatch({ type: 'setLayoutMode', mode: next });
      return JSON.stringify({ layout: next });
    },
  });

  mc.registerTool({
    name: 'search_mail',
    description: 'Filter the visible notes with a plain search string.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string' } },
      required: ['query'],
    },
    execute: ({ query }) => {
      const q = String(query ?? '');
      controller.dispatch({ type: 'setSimpleQuery', query: q });
      return JSON.stringify({ query: q });
    },
  });
}

export default function PilesDemo(props: PilesDemoProps) {
  let host: HTMLDivElement | undefined;

  onMount(() => {
    if (!host) return;
    const controller = new PilesController(loadMockDoc(loadFixtureMessages()));
    registerDeskTools(controller);
    const unmount = mountPilesApp({
      root: host,
      controller,
      providerChrome: props.providerChrome ?? false,
      freezeLifecycle: true,
    });
    onCleanup(unmount);
  });

  return <div class="demo-stage" ref={host} />;
}
