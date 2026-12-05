import { createNodeEngine } from '@mermanjs/node';

// Keep raw Mermaid blocks available to Shiki; reserve a separate language
// marker for blocks that will be replaced by diagrams after highlighting.
export function remarkMermaid() {
  return (tree) => {
    function visit(node) {
      if (node.type === 'code' && node.lang === 'mermaid' && !node.meta?.split(/\s+/).includes('raw')) {
        node.lang = 'mermaid-render';
      }
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}

// Render diagrams as images so SVG IDs and styles stay isolated from the page
// and from other diagrams. No rendering code is shipped to the browser.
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
          engine ??= await createNodeEngine();
          const svg = await engine.renderSvg(source, {
            optionsJson: JSON.stringify({
              //theme: { preset: 'editor', appearance: 'dark' },
              theme: { preset: 'ayu', appearance: 'dark' },
            }),
          });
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
