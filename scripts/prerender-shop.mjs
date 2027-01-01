// Renders the shop pages to static HTML after `vite build`.
import { build } from "vite";
import { readFile, writeFile, rm } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const outDir = `${root}dist-ssr-shop`;

await build({
  root,
  logLevel: "warn",
  build: {
    ssr: "src/shop/entry-server.tsx",
    outDir,
    emptyOutDir: true,
    rollupOptions: { input: "src/shop/entry-server.tsx" },
  },
});

const ssr = await import(pathToFileURL(`${outDir}/entry-server.js`).href);
const marker = '<div id="root"></div>';

async function writePage(relativePath, html) {
  const page = `${root}dist/${relativePath}`;
  const current = await readFile(page, "utf8");
  if (!current.includes(marker)) {
    throw new Error(`prerender: #root marker not found in dist/${relativePath}`);
  }
  let next = current.replace(marker, `<div id="root">${html}</div>`);
  // Nested GitHub Pages routes need root-absolute asset URLs.
  next = next.replace(/(href|src)="\.\.?\/(?:\.\.\/)*assets\//g, '$1="/assets/');
  await writeFile(page, next);
}

await writePage("shop/index.html", ssr.renderShop());
await writePage("shop/thanks/index.html", ssr.renderThanks());
await writePage("shop/cancel/index.html", ssr.renderCancel());
await rm(outDir, { recursive: true, force: true });
console.log("prerender: shop pages rendered");
