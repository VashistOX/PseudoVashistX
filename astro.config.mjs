import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Set SITE_URL when you deploy (for example https://pseudo.yourdomain.com).
// It feeds canonical links, the sitemap and social previews.
const site = process.env.SITE_URL || 'https://pseudo-vashistx.vercel.app';

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { format: 'directory' },
  compressHTML: true,
  markdown: { syntaxHighlight: false },
  integrations: [sitemap()],
});
