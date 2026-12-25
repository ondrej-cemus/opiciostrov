// 4.2.4: diagnostický panel (F3). Měří plynulost a zátěž přímo ve hře hráče,
// aby šlo porovnat skutečné grafické karty před optimalizacemi a po nich.
// Panel nic nemění na hře a když je zavřený, stojí jen zápis času snímku do kruhové paměti.

const HISTORY = 300;

// 5.4.1: Proč byl snímek pomalý? Snímek delší než `limit` ms se počítá jako „hra pomalá“, když kód hry
// v předchozím snímku zabral víc než `share` obvyklého intervalu; jinak hra skončila včas a snímek
// přesto vypadl (prohlížeč, skládání obrazu, grafická karta) – to ubíráním grafiky ve hře opravit nejde.
// intervals[i] = čas mezi snímky, works[i] = čas kódu hry ve snímku, který tomu intervalu předcházel.
export function slowCauses(intervals, works, limit = 25, share = 0.8) {
  const n = Math.min(intervals.length, works.length);
  if (!n) return { busy: 0, dropped: 0, usual: 0 };
  const sorted = Array.from(intervals.slice(0, n)).sort((a, b) => a - b), usual = sorted[n >> 1];
  let busy = 0, dropped = 0;
  for (let i = 0; i < n; i++) if (intervals[i] > limit) { if (works[i] > usual * share) busy++; else dropped++; }
  return { busy: busy / n, dropped: dropped / n, usual };
}
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i;

// 5.4.4: Po čem snímky vypadávají? Pro každý druh snímku (s přepisem ukazatelů, s překreslením stínů, ostatní)
// vrací podíl těch, po kterých následoval pomalý interval. flags[i]: bit 1 = ve snímku před intervalem se
// přepisovaly ukazatele, bit 2 = překreslovala se stínová mapa.
export function dropRates(intervals, flags, limit = 25) {
  const n = Math.min(intervals.length, flags.length), sum = { hud: [0, 0], shadow: [0, 0], plain: [0, 0] };
  for (let i = 0; i < n; i++) {
    const slow = intervals[i] > limit ? 1 : 0, f = flags[i];
    if (f & 1) { sum.hud[0]++; sum.hud[1] += slow; }
    if (f & 2) { sum.shadow[0]++; sum.shadow[1] += slow; }
    if (!f) { sum.plain[0]++; sum.plain[1] += slow; }
  }
  const rate = ([all, slow]) => (all ? slow / all : 0);
  return { hud: rate(sum.hud), shadow: rate(sum.shadow), plain: rate(sum.plain), frames: { hud: sum.hud[0], shadow: sum.shadow[0], plain: sum.plain[0] } };
}

export function createDiagnostics(renderer, readGame) {
  const frames = new Float64Array(HISTORY);
  const sorted = new Float64Array(HISTORY);
  // 5.4.1: čas kódu hry na snímek a jeho části; before[i] = práce snímku, který předcházel intervalu frames[i]
  const before = new Float64Array(HISTORY), work = new Float64Array(HISTORY);
  let lastWork = 0, workCount = 0, workHead = 0, renderMs = 0, hudMs = 0, panelMs = 0;
  // 5.4.4: druh snímku před každým intervalem a práce prohlížeče po snímku (styl, rozvržení, překreslení stránky)
  const flagsBefore = new Uint8Array(HISTORY), after = new Float64Array(HISTORY);
  let lastFlags = 0, afterCount = 0, afterHead = 0, afterHudSum = 0, afterHudN = 0, afterPlainSum = 0, afterPlainN = 0, pendingFlags = 0;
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

  function workStats() {
    let sum = 0;
    for (let i = 0; i < workCount; i++) { sum += work[i]; sorted[i] = work[i]; }
    const view = sorted.subarray(0, workCount).sort();
    return { mean: workCount ? sum / workCount : 0, p99: workCount ? view[Math.min(workCount - 1, Math.floor(0.99 * (workCount - 1) + 0.5))] : 0 };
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
      ...(() => {
        const w = workStats(), c = slowCauses(frames.subarray(0, count), before.subarray(0, count));
        return { kodHryMs: +w.mean.toFixed(2), kodHryP99Ms: +w.p99.toFixed(2), kresleniMs: +renderMs.toFixed(2), ukazateleMs: +hudMs.toFixed(2), panelMs: +panelMs.toFixed(2),
          pomalaHraProcent: +(100 * c.busy).toFixed(1), vypadleProcent: +(100 * c.dropped).toFixed(1) };
      })(),
      ...(() => {
        const d = dropRates(frames.subarray(0, count), flagsBefore.subarray(0, count));
        let sum = 0;
        for (let i = 0; i < afterCount; i++) { sum += after[i]; sorted[i] = after[i]; }
        const view = sorted.subarray(0, afterCount).sort();
        return { poSnimkuMs: +(afterCount ? sum / afterCount : 0).toFixed(2), poSnimkuP99Ms: +(afterCount ? view[Math.min(afterCount - 1, Math.floor(0.99 * (afterCount - 1) + 0.5))] : 0).toFixed(2),
          poUkazatelichMs: +(afterHudN ? afterHudSum / afterHudN : 0).toFixed(2), poBeznemMs: +(afterPlainN ? afterPlainSum / afterPlainN : 0).toFixed(2),
          vypadlePoUkazatelichProcent: +(100 * d.hud).toFixed(1), vypadlePoStinechProcent: +(100 * d.shadow).toFixed(1), vypadleJinakProcent: +(100 * d.plain).toFixed(1) };
      })(),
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
      "Kód hry na snímek: průměr " + s.kodHryMs + " ms · P99 " + s.kodHryP99Ms + " ms (AI + fyzika " + s.aiAFyzikaMs + " · kreslení " + s.kresleniMs + " · ukazatele " + s.ukazateleMs + " · tento panel " + s.panelMs + ")", // 5.4.1
      "Pomalé snímky podle příčiny: hra pomalá " + s.pomalaHraProcent + " % · vypadlé, i když hra skončila včas " + s.vypadleProcent + " %",
      "Prohlížeč po snímku: průměr " + s.poSnimkuMs + " ms · P99 " + s.poSnimkuP99Ms + " ms · po přepisu ukazatelů " + s.poUkazatelichMs + " ms · jinak " + s.poBeznemMs + " ms", // 5.4.4
      "Po čem snímky vypadávají: po přepisu ukazatelů " + s.vypadlePoUkazatelichProcent + " % · po překreslení stínů " + s.vypadlePoStinechProcent + " % · po ostatních " + s.vypadleJinakProcent + " %",
      ...(s.opice ? ["Opice: " + s.opice] : []), // 5.0.1
      "GPU: " + s.gpu,
      s.webgl + " · hardwarová akcelerace: " + s.akcelerace,
      s.prohlizec,
    ].join("\n");
  }

  function paint(now) {
    if (!panel || panel.hidden || now - lastPaint < 250) return;
    lastPaint = now;
    const start = performance.now();
    panel.querySelector("pre").textContent = text();
    panelMs = performance.now() - start;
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
      before[head] = lastWork;
      flagsBefore[head] = lastFlags;
      head = (head + 1) % HISTORY;
      count = Math.min(HISTORY, count + 1);
    },
    // 5.4.1: čas kódu hry v právě dokončeném snímku; kreslení = odeslání scény, ukazatele = přepis HUD (největší z poslední doby)
    // 5.4.4: práce prohlížeče mezi koncem kódu hry a první další úlohou (měří hra zprávou poslanou na konci snímku)
    after(ms) {
      if (!(ms >= 0 && ms < 1000)) return;
      after[afterHead] = ms;
      afterHead = (afterHead + 1) % HISTORY;
      afterCount = Math.min(HISTORY, afterCount + 1);
      if (pendingFlags & 1) { afterHudSum = afterHudSum * 0.98 + ms; afterHudN = afterHudN * 0.98 + 1; }
      else { afterPlainSum = afterPlainSum * 0.98 + ms; afterPlainN = afterPlainN * 0.98 + 1; }
    },
    work(total, render, hud, flags = 0) {
      lastFlags = pendingFlags = flags;
      lastWork = total;
      work[workHead] = total;
      workHead = (workHead + 1) % HISTORY;
      workCount = Math.min(HISTORY, workCount + 1);
      renderMs += (render - renderMs) * 0.1;
      hudMs = Math.max(hud, hudMs * 0.98);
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
