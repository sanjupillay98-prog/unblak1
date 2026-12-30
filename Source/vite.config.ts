import { defineConfig } from "vite";
import vinext from "vinext";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [vinext()],
  resolve: {
    alias: [{
      find: /^cloudflare:workers$/,
      replacement: fileURLToPath(new URL("./server/local-bindings.ts", import.meta.url)),
    }],
  },
});
