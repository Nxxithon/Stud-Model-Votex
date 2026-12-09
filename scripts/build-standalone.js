import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const { output } = await build({
  configFile: false,
  build: {
    write: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const entry = output.find(file => file.type === 'chunk' && file.isEntry);
const style = output.find(file => file.type === 'asset' && file.fileName.endsWith('.css'));
if (!entry || !style || output.filter(file => file.type === 'chunk').length !== 1 || entry.imports.length) {
  throw new Error('Expected a self-contained script and stylesheet.');
}
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const page = html
  .replace('</head>', () => `<style>${style.source}</style>\n</head>`)
  .replace('<script type="module" src="/src/studio.js"></script>',
    () => `<script type="module">${entry.code.replaceAll(/<\/script/gi, '<\\/script')}</script>`);
await writeFile(new URL('../docs/index.html', import.meta.url), page);
