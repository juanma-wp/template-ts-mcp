// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const owner = process.env.DOCS_OWNER ?? 'example';
const repo = process.env.DOCS_REPO ?? 'mcp-server-template';

export default defineConfig({
  site: `https://${owner}.github.io`,
  base: `/${repo}`,
  integrations: [
    starlight({
      title: '{{SERVER_NAME}}',
      description: '{{DESCRIPTION}}',
      social: [{ icon: 'github', label: 'GitHub', href: '{{REPOSITORY_URL}}' }],
      sidebar: [
        { label: 'Getting started', slug: 'getting-started' },
        { label: 'Client setup', slug: 'clients' },
        {
          label: 'Tools',
          items: [{ autogenerate: { directory: 'tools' } }],
        },
        { label: 'Configuration', slug: 'configuration' },
        { label: 'FAQ', slug: 'faq' },
        { label: 'Changelog', slug: 'changelog' },
        {
          label: 'Contributing / Internals',
          items: [
            { label: 'Architecture', slug: 'architecture' },
            { autogenerate: { directory: 'decisions' } },
          ],
        },
      ],
    }),
  ],
});
