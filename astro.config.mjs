import { defineConfig } from 'astro/config';
import { site } from './src/site.ts';

export default defineConfig({
  site: site.url,
  image: { layout: 'constrained' },
  markdown: { shikiConfig: { theme: 'github-light' } },
});
