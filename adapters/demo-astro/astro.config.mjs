import { defineConfig } from 'astro/config';
import solid from '@astrojs/solid-js';

export default defineConfig({
  site: 'https://hci-nerdz.github.io',
  base: '/piles/',
  trailingSlash: 'always',
  integrations: [solid({ include: ['**/solid/**'] })],
});
