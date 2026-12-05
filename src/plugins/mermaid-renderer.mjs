import { createNodeEngine } from '@mermanjs/node';

// Shared by plain fences and MermaidTabs so both use the same appearance.
// Change this preset/appearance to change the site's build-time diagram theme.
export const mermaidOptions = {
  optionsJson: JSON.stringify({ theme: { preset: 'ayu', appearance: 'dark' } }),
};

export async function renderMermaid(source) {
  const engine = await createNodeEngine();
  try {
    return await engine.renderSvg(source, mermaidOptions);
  } finally {
    await engine.dispose();
  }
}
