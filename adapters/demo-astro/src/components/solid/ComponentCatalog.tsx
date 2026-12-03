import { For } from 'solid-js';
import type { Sentiment } from '@hci-nerdz/piles-core';
import {
  messagePreviewCardEl,
  pileStackEl,
  sentimentBadgeEl,
  sentimentLegendEl,
  tabTrayEl,
  layoutModeToggleEl,
} from '@hci-nerdz/piles-web-vanilla';
import { loadFixtureMessages } from '../../lib/fixtures';

function mount(el: HTMLElement, node: HTMLElement) {
  el.replaceChildren(node);
}

export default function ComponentCatalog() {
  const messages = loadFixtureMessages();
  const sample = messages[0]!;
  const github = messages.filter((m) => m.sender.domain.includes('github'));

  return (
    <div>
      <section class="catalog-section">
        <h2>How a note feels</h2>
        <p>Five named colors. You should be able to say the feeling without opening the message.</p>
        <div class="catalog-stage" style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap' }}>
          <For each={(['good', 'mostly_good', 'neutral', 'mostly_bad', 'bad'] as Sentiment[])}>
            {(s) => <div ref={(el) => el && mount(el, sentimentBadgeEl(s))} />}
          </For>
        </div>
      </section>

      <section class="catalog-section">
        <h2>A message preview</h2>
        <p>Sender, feeling, subject, and enough of the body to decide whether to open it.</p>
        <div class="catalog-stage" style={{ position: 'relative', height: '12rem' }}>
          <div ref={(el) => el && mount(el, messagePreviewCardEl({ message: { ...sample, canvas: { ...sample.canvas, x: 12, y: 12, rotation: -1.5 } } }))} />
        </div>
      </section>

      <section class="catalog-section">
        <h2>A sender pile</h2>
        <p>Mail you have already glanced at, stacked under that sender instead of staying in the list.</p>
        <div class="catalog-stage" style={{ position: 'relative', height: '10rem' }}>
          <div
            ref={(el) =>
              el &&
              mount(
                el,
                pileStackEl({
                  pile: {
                    id: 'pile-github',
                    label: 'GitHub',
                    domain: 'github.com',
                    messageIds: github.map((m) => m.id),
                  },
                  messages: github,
                  onExpand: () => {},
                }),
              )
            }
          />
        </div>
      </section>

      <section class="catalog-section">
        <h2>Mail you have open</h2>
        <p>The tray holds only what you chose. Closing one does not load the next.</p>
        <div class="catalog-stage" style={{ 'max-width': '16rem' }}>
          <div
            ref={(el) =>
              el &&
              mount(
                el,
                tabTrayEl({
                  tabs: [
                    {
                      id: 't1',
                      messageId: sample.id,
                      kind: 'open',
                      label: sample.subject,
                    },
                  ],
                  selectedId: sample.id,
                  onSelect: () => {},
                  onDismiss: () => {},
                }),
              )
            }
          />
        </div>
      </section>

      <section class="catalog-section">
        <h2>Desk or grid</h2>
        <p>The same notes, either free on the desk or lined up. The legend is the color key.</p>
        <div class="catalog-stage" style={{ display: 'flex', gap: '1rem', 'align-items': 'center', 'flex-wrap': 'wrap' }}>
          <div ref={(el) => el && mount(el, layoutModeToggleEl('canvas', () => {}))} />
          <div ref={(el) => el && mount(el, sentimentLegendEl())} />
        </div>
      </section>
    </div>
  );
}
