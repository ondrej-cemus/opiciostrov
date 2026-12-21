// Převzato z livehash.py: rozmístění světa (předměty, zdi, plošiny, pečeti, stromy, zvířata) se nesmí změnit.
import { test, expect } from "@playwright/test";
import { openGame, noErrors } from "../helpers.js";
import crypto from "node:crypto";

test("rozmístění světa odpovídá verzi 4.2.0", async ({ page }) => {
  const { ev, errors } = await openGame(page);
  const arr = await ev("()=>[loot,walls,platforms,relics,trees,animals].map(a=>a.map(v=>[v.x,v.y??v.o?.position.y??height(v.x,v.z),v.z])).map(a=>JSON.stringify(a))");
  const h = crypto.createHash("sha1").update("[" + arr.join(",") + "]").digest("hex");
  expect(h).toBe("ee204b91fb176468abc6f292865c50c719dbb7cd");
  noErrors(errors);
});
