import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// npm run build        → dist/        (web: samostatné soubory s otiskem v názvu)
// npm run build:single → dist-single/ (jeden HTML soubor, funguje i otevřený z disku)
// OPICE_TEST=1 vite    → vývojový server s testovacím přístupem window.__inspect (jen pro testy)

// Testy potřebují sahat na vnitřní stav hry. V testovacím režimu se na konec src/game.js
// připojí funkce, která vyhodnotí výraz přímo v rozsahu modulu hry. Do buildů se nikdy nedostane.
function testHook() {
  return {
    name: "opice-test-hook",
    apply: "serve",
    transform(code, id) {
      if (process.env.OPICE_TEST !== "1" || !id.endsWith("/src/game.js")) return null;
      return code + '\nwindow.__inspect=(source,arg)=>{let x=eval(source);return typeof x==="function"?x(arg):x};\n';
    },
  };
}

export default defineConfig(({ mode }) => {
  const single = mode === "single";
  return {
    base: "./",
    // CNAME patří jen k webu na GitHub Pages, ne do offline souboru.
    publicDir: single ? false : "public",
    // Offline soubor nemá vedle sebe ikony ani manifest; odkazy na ně by jen hlásily chybu.
    plugins: [testHook(), ...(single ? [viteSingleFile(), { name: "opice-bez-manifestu", transformIndexHtml: (html) => html.replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>/g, "") }] : [])],
    // Stejná úroveň minifikace jako původní build 4.2.0 (esbuild bez přejmenování proměnných).
    esbuild: { minifyIdentifiers: false, legalComments: "inline" },
    server: { port: 5199, strictPort: true },
    // Three.js připravit hned při startu vývojového serveru, aby se stránka během testu nepřenačítala.
    optimizeDeps: { include: ["three"] },
    preview: { port: 5198, strictPort: true },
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
