// 4.2.4: diagnostický panel (F3). Měří plynulost a zátěž přímo ve hře hráče,
// aby šlo porovnat skutečné grafické karty před optimalizacemi a po nich.
// Panel nic nemění na hře a když je zavřený, stojí jen zápis času snímku do kruhové paměti.

const HISTORY = 300;
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i;

export function createDiagnostics(renderer, readGame) {
  const frames = new Float64Array(HISTORY);
  const sorted = new Float64Array(HISTORY);
  let count = 0,
    head = 0,
    stepsLast = 0,
    stepsSecond = 0,
    stepsWindow = 0,
    windowStart = performance.now(),
    aiMs = 0,
    calls = 0,
    triangles = 0,
    panel = null,
    lastPaint = 0,
    gpu = null;

  function readGpu() {
    if (gpu) return gpu;
    const gl = renderer.getContext();
    let name = "nezjištěno";
    try {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    } catch {}
    const software = SOFTWARE.test(name);
    gpu = {
      name,
      webgl: renderer.capabilities.isWebGL2 ? "WebGL 2" : "WebGL 1",
      acceleration: name === "nezjištěno" ? "nezjištěno" : software ? "NE – softwarové vykreslování" : "ano (podle názvu GPU)",
    };
    return gpu;
  }

  function percentile(p) {
    const n = count;
    if (!n) return 0;
    for (let i = 0; i < n; i++) sorted[i] = frames[i];
    const view = sorted.subarray(0, n).sort();
    return view[Math.min(n - 1, Math.floor((p / 100) * (n - 1) + 0.5))];
  }

  // podíl snímků delších než 25 ms v posledních 300 snímcích
  function slowShare() {
    let n = 0;
    for (let i = 0; i < count; i++) if (frames[i] > 25) n++;
    return count ? n / count : 0;
  }

  function stats() {
    let sum = 0;
    for (let i = 0; i < count; i++) sum += frames[i];
    const mean = count ? sum / count : 0;
    const p95 = percentile(95),
      p99 = percentile(99);
    const g = readGame(),
      canvas = renderer.domElement,
      info = readGpu();
    return {
      verze: g.version,
      fps: mean ? +(1000 / mean).toFixed(1) : 0,
      casSnimkuMs: +mean.toFixed(2),
      p95Ms: +p95.toFixed(2),
      p99Ms: +p99.toFixed(2),
      low1Fps: p99 ? +(1000 / p99).toFixed(1) : 0,
      krokyFyzikyPosledniSnimek: stepsLast,
      krokyFyzikyZaSekundu: stepsSecond,
      aiAFyzikaMs: +aiMs.toFixed(2),
      drawCalls: calls,
      trojuhelniky: triangles,
      aktivniNpc: g.activeNpc,
      rozliseni: canvas.width + " × " + canvas.height,
      dprHry: +renderer.getPixelRatio().toFixed(2),
      dprZarizeni: +(globalThis.devicePixelRatio || 1).toFixed(2),
      limitRozliseni: +g.adaptiveLimit.toFixed(2),
      kvalita: g.quality,
      misto: g.place ?? "",
      opice: g.hero ?? "",
      pomalychSnimkuProcent: +(100 * slowShare()).toFixed(1),
      gpu: info.name,
      webgl: info.webgl,
      akcelerace: info.acceleration,
      prohlizec: navigator.userAgent,
    };
  }

  function text() {
    const s = stats();
    return [
      "Opičí ostrov " + s.verze + " – diagnostika",
      "FPS " + s.fps + " · čas snímku " + s.casSnimkuMs + " ms",
      "P95 " + s.p95Ms + " ms · P99 " + s.p99Ms + " ms · 1% low " + s.low1Fps + " FPS",
      "Kroky fyziky: " + s.krokyFyzikyPosledniSnimek + " / snímek, " + s.krokyFyzikyZaSekundu + " / s · AI + fyzika " + s.aiAFyzikaMs + " ms",
      "Draw calls " + s.drawCalls + " · trojúhelníky " + s.trojuhelniky.toLocaleString("cs-CZ") + " · aktivní NPC " + s.aktivniNpc,
      "Rozlišení " + s.rozliseni + " · DPR hry " + s.dprHry + " (zařízení " + s.dprZarizeni + ", strop " + s.limitRozliseni + ")",
      "Grafika: " + s.kvalita,
      "Místo: " + s.misto + " · pomalých snímků (nad 25 ms) " + s.pomalychSnimkuProcent + " %",
      ...(s.opice ? ["Opice: " + s.opice] : []), // 5.0.1
      "GPU: " + s.gpu,
      s.webgl + " · hardwarová akcelerace: " + s.akcelerace,
      s.prohlizec,
    ].join("\n");
  }

  function paint(now) {
    if (!panel || panel.hidden || now - lastPaint < 250) return;
    lastPaint = now;
    panel.querySelector("pre").textContent = text();
  }

  function build() {
    panel = document.createElement("div");
    panel.id = "diagnostics";
    panel.hidden = true;
    panel.setAttribute("role", "status");
    // Zavřít jde i bez klávesnice (dotyková zařízení nemají F3).
    panel.innerHTML = '<pre></pre><button type="button" class="copy">Kopírovat diagnostiku</button><button type="button" class="close">Zavřít</button><small>nebo F3</small>';
    panel.querySelector(".close").addEventListener("click", () => {
      panel.hidden = true;
    });
    panel.querySelector(".copy").addEventListener("click", async (e) => {
      const button = e.currentTarget,
        value = text();
      try {
        await navigator.clipboard.writeText(value);
        button.textContent = "Zkopírováno ✓";
      } catch {
        const area = document.createElement("textarea");
        area.value = value;
        panel.append(area);
        area.select();
        button.textContent = document.execCommand("copy") ? "Zkopírováno ✓" : "Označ text a zkopíruj";
        area.remove();
      }
      setTimeout(() => (button.textContent = "Kopírovat diagnostiku"), 1600);
    });
    document.body.append(panel);
  }

  return {
    frameStart(ms) {
      if (!(ms > 0 && ms < 1000)) return;
      frames[head] = ms;
      head = (head + 1) % HISTORY;
      count = Math.min(HISTORY, count + 1);
    },
    steps(n, ms) {
      stepsLast = n;
      stepsWindow += n;
      aiMs = ms;
      const now = performance.now();
      if (now - windowStart >= 1000) {
        stepsSecond = Math.round((stepsWindow * 1000) / (now - windowStart));
        stepsWindow = 0;
        windowStart = now;
      }
    },
    rendered() {
      calls = renderer.info.render.calls;
      triangles = renderer.info.render.triangles;
      paint(performance.now());
    },
    toggle(show) {
      if (!panel) build();
      panel.hidden = show === undefined ? !panel.hidden : !show;
      lastPaint = 0;
      paint(performance.now());
      return !panel.hidden;
    },
    get open() {
      return !!panel && !panel.hidden;
    },
    stats,
    text,
  };
}
