import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";

function liveDeskHome(): Plugin {
  const home = fileURLToPath(new URL("./live-home/index.html", import.meta.url));
  const serve = (req: { url?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b?: string) => void }, next: () => void) => {
    const path = req.url?.split("?")[0];
    if (path === "/" || path === "/index.html") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(readFileSync(home, "utf8"));
      return;
    }
    if (path === "/shop") {
      res.statusCode = 302;
      res.setHeader("Location", "/shop/");
      res.end();
      return;
    }
    next();
  };
  return {
    name: "live-desk-home",
    configureServer(server) {
      server.middlewares.use(serve);
    },
    configurePreviewServer(server) {
      server.middlewares.use(serve);
    },
  };
}

// base "./" keeps the static build portable for GitHub Pages later.
export default defineConfig({
  plugins: [liveDeskHome(), react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  base: "./",
  appType: "mpa",
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        work: fileURLToPath(new URL("./work/index.html", import.meta.url)),
        shop: fileURLToPath(new URL("./shop/index.html", import.meta.url)),
        shopThanks: fileURLToPath(new URL("./shop/thanks/index.html", import.meta.url)),
        shopCancel: fileURLToPath(new URL("./shop/cancel/index.html", import.meta.url)),
      },
    },
  },
});
