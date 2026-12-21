import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// npm run build        → dist/        (web: samostatné soubory s otiskem v názvu)
// npm run build:single → dist-single/ (jeden HTML soubor, funguje i otevřený z disku)
export default defineConfig(({ mode }) => {
  const single = mode === "single";
  return {
    base: "./",
    plugins: single ? [viteSingleFile()] : [],
    // Stejná úroveň minifikace jako původní build 4.2.0 (esbuild bez přejmenování proměnných).
    esbuild: { minifyIdentifiers: false, legalComments: "inline" },
    build: {
      target: "es2020",
      outDir: single ? "dist-single" : "dist",
      emptyOutDir: true,
      assetsInlineLimit: single ? Number.MAX_SAFE_INTEGER : 4096,
      chunkSizeWarningLimit: 2000,
      reportCompressedSize: false,
    },
  };
});
