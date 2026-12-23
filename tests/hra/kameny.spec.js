// 4.4.2: kameny – ozdoby nesmí přesáhnout kolizi, změnit data kamenů ani přidat volání kreslení.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import { rockExtras, rockLook, ROCK_TOP } from "../../src/rocks.js";

test("doplňky kamene drží tvar u kolize a jsou při každém výpočtu stejné", () => {
  let worstOver = 0, worstTop = 0, tops = 0, n = 0;
  for (let i = 0; i < 400; i++) {
    const big = i % 2 === 1,
      rock = { x: i * 3.37 - 500, y: 2, z: i * 1.91 + 40, r: big ? 0.95 : 0.62, h: big ? 0.87 : 0.6 },
      realm = i % 9,
      parts = rockExtras(rock, 0x918e74, realm, big);
    expect(parts).toEqual(rockExtras(rock, 0x918e74, realm, big));
    expect(rockLook(rock.x, rock.z, 0x918e74)).toEqual(rockLook(rock.x, rock.z, 0x918e74));
    for (const q of parts) {
      worstOver = Math.max(worstOver, Math.hypot(q.x - rock.x, q.z - rock.z) + Math.max(q.w, q.d) - rock.r);
      worstTop = Math.max(worstTop, q.y + q.h - (rock.y + rock.h));
      n++;
    }
    if (parts.length > 3 + (parts.filter((q) => q.y < rock.y + rock.h * 0.45 && q.w < rock.r * 0.6).length)) tops++;
  }
  console.log("doplňky kamene:", JSON.stringify({ dilu: n, nejvetsiPresahM: +worstOver.toFixed(3), nejvyssiNadKamenemM: +worstTop.toFixed(3) }));
  expect(worstOver, "díl nepřesáhne kolizní poloměr o víc než 20 cm").toBeLessThanOrEqual(0.2);
  expect(worstTop, "díl nevyčnívá nad kámen o víc než 20 cm").toBeLessThanOrEqual(0.2);
  expect(ROCK_TOP.length).toBe(9);
});

test("kameny ve hře: data a kolize beze změny, žádné nové volání kreslení", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  await ev("()=>{localStorage.clear();start(2);tick(prev+16)}");
  const r = await ev(`()=>{
    let hash=0;for(const a of rocks)for(const v of [a.x,a.y,a.z,a.r,a.h])hash=(hash*31+Math.round(v*1000))>>>0;
    P.set(0,height(0,17),17);nearby();camera(true);
    renderer.info.autoReset=false;renderer.info.reset();fallingLeaves().points.visible=false;renderer.render(scene,cam);
    const calls=renderer.info.render.calls,tris=renderer.info.render.triangles;renderer.info.autoReset=true;
    return {kamenu:rocks.length,upraveno:rockStats.rocks,dilu:rockStats.parts,otiskKamenu:hash,zdi:walls.length,volani:calls,trojuhelniku:tris}}`);
  console.log("kameny:", JSON.stringify(r));
  test.info().annotations.push({ type: "kameny", description: JSON.stringify(r) });
  expect(r.upraveno).toBe(r.kamenu);
  expect(r.dilu).toBeGreaterThan(r.kamenu * 3);
  expect(r.zdi, "žádná nová kolize").toBe(1625);
  // 4.4.5: rozpočet zvýšen o 2 – kola vozidel jsou nově samostatná instancovaná síť (kreslení + stín)
  expect(r.volani, "volání kreslení ve vesnici (4.4.1: 272, od 4.4.5: 274)").toBeLessThanOrEqual(274);
  noErrors(errors);
});
