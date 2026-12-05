import { createNodeEngine } from '@mermanjs/node';
import { mermaidOptions } from './mermaid-renderer.mjs';

// Remark runs on Markdown nodes before syntax highlighting:
//   mermaid       -> mark for SVG rendering by rehypeMermaid below
//   mermaid raw   -> leave as Mermaid code for Shiki to highlight
//   mermaid tabs  -> replace with a MermaidTabs component (MDX only)
// The internal language marker is excluded from Shiki in astro.config.mjs.
export function remarkMermaid() {
  return (tree, file) => {
    let hasTabs = false;
    function visit(node) {
      const flags = node.meta?.split(/\s+/) ?? [];
      if (node.type === 'code' && node.lang === 'mermaid' && flags.includes('tabs')) {
        if (!String(file.path ?? '').endsWith('.mdx')) {
          file.fail('Mermaid tabs require an MDX file.', node.position);
        }
        if (flags.includes('raw')) file.fail('A Mermaid block cannot use both raw and tabs.', node.position);
        hasTabs = true;
        // An MDX JSX node is equivalent to <MermaidTabsGenerated source="..." />.
        // Its source attribute holds the original fence text, so both views
        // are generated from the same input without duplicating it in the post.
        node.type = 'mdxJsxFlowElement';
        node.name = 'MermaidTabsGenerated';
        node.attributes = [{ type: 'mdxJsxAttribute', name: 'source', value: node.value }];
        node.children = [];
        delete node.lang;
        delete node.meta;
        delete node.value;
      } else if (node.type === 'code' && node.lang === 'mermaid' && !flags.includes('raw')) {
        node.lang = 'mermaid-render';
      }
      node.children?.forEach(visit);
    }
    visit(tree);
    if (hasTabs) {
      // The generated JSX needs a component binding in the MDX module. Insert
      // one import per document, regardless of how many tabbed fences it has.
      const value = 'import MermaidTabsGenerated from "/src/components/MermaidTabs.astro"';
      tree.children.unshift({
        // mdxjsEsm is an MDX import/export node. `value` is its source text;
        // MDX also needs the equivalent ESTree syntax tree to compile it.
        type: 'mdxjsEsm', value,
        data: { estree: {
          type: 'Program', sourceType: 'module', body: [{
            type: 'ImportDeclaration',
            specifiers: [{ type: 'ImportDefaultSpecifier', local: { type: 'Identifier', name: 'MermaidTabsGenerated' } }],
            source: { type: 'Literal', value: '/src/components/MermaidTabs.astro', raw: '"/src/components/MermaidTabs.astro"' },
          }],
        } },
      });
    }
  };
}

// Rehype runs on HTML-like nodes after highlighting. Replace the marked code
// blocks with SVG images; raw blocks have already been highlighted by Shiki.
// Image embedding isolates SVG IDs and styles from the page and other diagrams,
// and no Mermaid renderer is shipped to the browser.
export default function rehypeMermaid() {
  return async (tree, file) => {
    let engine;

    async function transform(node) {
      if (!node.children) return;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        const code = child.tagName === 'pre' && child.children?.find(
          (element) => element.tagName === 'code' && element.properties?.className?.includes('language-mermaid-render'),
        );
        if (!code) {
          await transform(child);
          continue;
        }

        const source = code.children.map((part) => part.value ?? '').join('');
        let catalog = null;
        try {
          // Initialize only for documents with diagrams and reuse within this
          // document. Always dispose below, including when rendering fails.
          engine ??= await createNodeEngine();
          const svg = await engine.renderSvg(source, mermaidOptions);
          node.children[i] = {
            type: 'element',
            tagName: 'img',
            properties: {
              src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
              alt: 'Mermaid diagram',
              loading: 'lazy',
            },
            children: [],
          };
        } catch (error) {
          file.fail(`Failed to render Mermaid diagram: ${error.message} ${JSON.stringify(catalog)}`, child.position);
        }
      }
    }

    try {
      await transform(tree);
    } finally {
      await engine?.dispose();
    }
  };
}
