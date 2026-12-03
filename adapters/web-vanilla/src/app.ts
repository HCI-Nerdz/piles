import type { PilesController } from '@hci-nerdz/piles-controller';
import { landingMessages, pileMessages, sortedMessages } from '@hci-nerdz/piles-controller';
import {
  advancedSearchPanelEl,
  canvasSurfaceEl,
  gridLayoutEl,
  layoutModeToggleEl,
  messageViewEl,
  providerChromeShellEl,
  searchBarEl,
  sentimentLegendEl,
  tabTrayEl,
} from './components';

export interface MountPilesOptions {
  root: HTMLElement;
  controller: PilesController;
  providerChrome?: boolean;
  /** Demo desks stay on the composed picture instead of aging every note into a pile. */
  freezeLifecycle?: boolean;
}

export function mountPilesApp(opts: MountPilesOptions): () => void {
  const { controller } = opts;
  const root = document.createElement('div');
  root.className = 'piles-root';

  const toolbar = document.createElement('div');
  toolbar.className = 'piles-toolbar';

  const main = document.createElement('div');
  main.className = 'piles-main';

  const contentArea = document.createElement('div');

  function render(): void {
    const state = controller.getState();
    toolbar.replaceChildren(
      layoutModeToggleEl(state.layoutMode, (mode) =>
        controller.dispatch({ type: 'setLayoutMode', mode }),
      ),
      searchBarEl(
        state.simpleQuery,
        (q) => controller.dispatch({ type: 'setSimpleQuery', query: q }),
        () => controller.dispatch({ type: 'toggleAdvancedSearch' }),
        state.showAdvancedSearch,
      ),
      sentimentLegendEl(),
    );

    const tray = tabTrayEl({
      tabs: state.tray,
      selectedId: state.selectedMessageId,
      onSelect: (id) => {
        controller.dispatch({ type: 'selectMessage', messageId: id });
        controller.dispatch({ type: 'openMessage', messageId: id });
      },
      onDismiss: (tabId) => controller.dispatch({ type: 'dismissTab', tabId }),
    });

    const landing = landingMessages(state);
    const sorted = sortedMessages(state);
    const visible = [...landing, ...sorted];

    if (state.layoutMode === 'canvas') {
      const canvas = canvasSurfaceEl({
        messages: landing,
        piles: state.doc.piles.filter((p) => pileMessages(state, p.id).length > 0),
        pileMessages: (id) => pileMessages(state, id),
        selectedId: state.selectedMessageId,
        onOpen: (id) => controller.dispatch({ type: 'openMessage', messageId: id }),
        onMove: (id, x, y) =>
          controller.dispatch({ type: 'moveMessage', messageId: id, canvas: { x, y } }),
        onSelect: (id) => controller.dispatch({ type: 'bringToFront', messageId: id }),
        onExpandPile: (pileId) => controller.dispatch({ type: 'expandPile', pileId }),
      });
      if (state.nestedCanvas) {
        const nested = canvasSurfaceEl({
          messages: state.nestedCanvas.messages,
          piles: [],
          pileMessages: () => [],
          selectedId: state.selectedMessageId,
          showSorted: false,
          onOpen: (id) => controller.dispatch({ type: 'openMessage', messageId: id }),
          onMove: (id, x, y) =>
            controller.dispatch({ type: 'moveMessage', messageId: id, canvas: { x, y } }),
          onSelect: (id) => controller.dispatch({ type: 'bringToFront', messageId: id }),
          onExpandPile: () => {},
        });
        const pile = state.doc.piles.find((p) => p.id === state.expandedPileId);
        const bar = document.createElement('div');
        bar.className = 'piles-nested-bar';
        const back = document.createElement('button');
        back.type = 'button';
        back.className = 'piles-back';
        back.textContent = 'Inbox';
        back.addEventListener('click', () => controller.dispatch({ type: 'closeNestedCanvas' }));
        const title = document.createElement('strong');
        title.textContent = pile?.label ?? 'Pile';
        bar.append(back, title);
        contentArea.replaceChildren(bar, nested);
      } else {
        contentArea.replaceChildren(canvas);
      }
    } else {
      contentArea.replaceChildren(
        gridLayoutEl(visible, {
          selectedId: state.selectedMessageId,
          onOpen: (id) => controller.dispatch({ type: 'openMessage', messageId: id }),
        }),
      );
    }

    if (state.showAdvancedSearch) {
      main.replaceChildren(
        advancedSearchPanelEl(state.advancedQuery, (q) =>
          controller.dispatch({ type: 'setAdvancedQuery', query: q }),
        ),
        contentArea,
      );
    } else {
      main.replaceChildren(contentArea);
    }

    if (state.selectedMessageId) {
      const msg = state.doc.messages.find((m) => m.id === state.selectedMessageId);
      if (msg) {
        const split = document.createElement('div');
        split.className = 'piles-read-split';
        split.append(main, messageViewEl(msg));
        root.replaceChildren(toolbar, tray, split);
        return;
      }
    }

    root.replaceChildren(toolbar, tray, main);
  }

  const unsub = controller.subscribe(render);
  render();

  const mounted = opts.providerChrome
    ? providerChromeShellEl(root, 'Gmail')
    : root;
  opts.root.replaceChildren(mounted);

  const tick = opts.freezeLifecycle ? 0 : window.setInterval(() => controller.tick(), 60_000);
  return () => {
    unsub();
    if (tick) clearInterval(tick);
  };
}

export * from './components';
