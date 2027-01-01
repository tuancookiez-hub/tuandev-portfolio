// After the Vite build, put the live desk homepage back at dist/index.html.
// main's React homepage is an older HyAtlas page; tuandev.app currently serves
// the desk. Shop links are already patched into live-home/index.html.
import { copyFile, mkdir, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = `${root}live-home/index.html`;
const dest = `${root}dist/index.html`;

await access(source);
await mkdir(`${root}dist`, { recursive: true });
await copyFile(source, dest);
console.log("overlay: dist/index.html restored from live-home/index.html");
