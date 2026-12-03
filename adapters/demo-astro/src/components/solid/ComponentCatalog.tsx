import { For } from 'solid-js';
import type { Sentiment } from '@hci-nerdz/piles-core';
import { SENTIMENT_COLORS, SENTIMENT_LABELS } from '@hci-nerdz/piles-core';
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

  return (
    <div>
      <section class="catalog-section">
        <h2>SentimentBadge</h2>
        <div class="catalog-stage" style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap' }}>
          <For each={(['good', 'mostly_good', 'neutral', 'mostly_bad', 'bad'] as Sentiment[])}>
            {(s) => (
              <div ref={(el) => el && mount(el, sentimentBadgeEl(s))} />
            )}
          </For>
        </div>
      </section>

      <section class="catalog-section">
        <h2>MessagePreviewCard</h2>
        <div
          class="catalog-stage"
          style={{ position: 'relative', height: '10rem' }}
          ref={(el) => mount(el, messagePreviewCardEl({ message: sample }))}
        />
      </section>

      <section class="catalog-section">
        <h2>PileStack</h2>
        <div
          class="catalog-stage"
          style={{ position: 'relative', height: '10rem' }}
          ref={(el) =>
            mount(
              el,
              pileStackEl({
                pile: {
                  id: 'pile-github',
                  label: 'GitHub',
                  domain: 'github.com',
                  messageIds: ['a', 'b'],
                },
                messages: messages.filter((m) => m.sender.domain.includes('github')),
                onExpand: () => {},
              }),
            )
          }
        />
      </section>

      <section class="catalog-section">
        <h2>TabTray</h2>
        <div
          class="catalog-stage"
          style={{ width: '14rem' }}
          ref={(el) =>
            mount(
              el,
              tabTrayEl({
                tabs: [
                  {
                    id: 't1',
                    messageId: sample.id,
                    kind: 'open',
                    label: sample.subject.slice(0, 30),
                  },
                ],
                selectedId: sample.id,
                onSelect: () => {},
                onDismiss: () => {},
              }),
            )
          }
        />
      </section>

      <section class="catalog-section">
        <h2>LayoutModeToggle &amp; legend</h2>
        <div class="catalog-stage" style={{ display: 'flex', gap: '1rem', 'align-items': 'center' }}>
          <div ref={(el) => mount(el, layoutModeToggleEl('canvas', () => {}))} />
          <div ref={(el) => mount(el, sentimentLegendEl())} />
        </div>
      </section>

      <section class="catalog-section">
        <h2>Color reference</h2>
        <div class="catalog-stage">
          <ul>
            <For each={Object.entries(SENTIMENT_LABELS)}>
              {([key, label]) => (
                <li>
                  <span
                    style={{
                      display: 'inline-block',
                      width: '1rem',
                      height: '1rem',
                      background: SENTIMENT_COLORS[key as Sentiment],
                      'margin-right': '0.35rem',
                      'vertical-align': 'middle',
                    }}
                  />
                  {label}
                </li>
              )}
            </For>
          </ul>
        </div>
      </section>
    </div>
  );
}
