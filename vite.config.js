import { defineConfig } from 'vite';
import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { version } from "./package.json";

// https://vitejs.dev/config/
export default defineConfig({
  base: "./",
  plugins: [
    svelte({
      preprocess: vitePreprocess()
    }),
    {
      name: "strip-dev-only",
      apply: "build",
      transformIndexHtml: (html) => html.replace(/\s*<!-- dev-only[\s\S]*?\/dev-only -->/, "")
    }
  ],
  build: {
    rollupOptions: {
      output: {
        assetFileNames: `[name]-v${version}.[ext]`,
        entryFileNames: `[name]-v${version}.js`,
        dir: "./dist",
      }
    }
  }
});
