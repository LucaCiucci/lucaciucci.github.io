// @ts-check
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';
import yaml from '@rollup/plugin-yaml';
import sitemap from '@astrojs/sitemap';

import icon from 'astro-icon';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { unified } from '@astrojs/markdown-remark';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';

import react from '@astrojs/react';

import rehypeMermaid, { remarkMermaid } from './src/plugins/rehype-mermaid.mjs';

const processor = unified({
  remarkPlugins: [remarkMath, remarkMermaid],
  rehypePlugins: [
    rehypeMermaid,
    rehypeKatex,
    rehypeSlug,
    [
      rehypeAutolinkHeadings,
      {
        behavior: 'wrap',
        properties: {
          className: ['heading-anchor'],
        },
      },
    ],
  ],
});

// https://astro.build/config
export default defineConfig({
  site: 'https://lucaciucci99.com',
  integrations: [mdx(), icon(), sitemap(), react()],
  markdown: {
    processor,
    // Remark marks diagrams with this internal language so Shiki leaves them
    // intact for the Mermaid rehype plugin; `mermaid raw` still gets highlighted.
    syntaxHighlight: { type: 'shiki', excludeLangs: ['mermaid-render'] },
  },
  vite: {
    plugins: [yaml()],
    resolve: {
      alias: {
        '$layouts': '/src/layouts',
      },
    },
  },
});
