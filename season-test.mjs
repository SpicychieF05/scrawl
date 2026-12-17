import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1366, 390, 375]) {
    const p = await b.newPage({
      viewport: { width, height: 812 },
      hasTouch: width < 500,
      isMobile: width < 500,
    });
    const base = process.env.BASE_URL;
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.setDefaultTimeout(5000);
    const snap = async (n, ms = 540) => {
      await p.waitForTimeout(ms);
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + "/" + n + width + ".png",
          fullPage: true,
        });
    };
    await p.goto(base);
    await p.evaluate(() => (localStorage.look = "[8,0,5,1]"));
    await p.reload();
    await p.locator(".bauble").first().click();
    await snap("snow", 1350);
    await p.locator(".botEntry").click();
    await p.locator(".choice>button").first().click();
    await snap("dropdown");
    await p.locator(".choice dialog[open]").getByText("High").click();
    await p.waitForTimeout(220);
    await p.keyboard.press("Escape");
    await p.getByText("Solo studio").click();
    const icon = () => p.locator("link[rel=icon]").getAttribute("href");
    const normal = await icon();
    await p.locator("canvas").click();
    assert.notEqual(await icon(), normal);
    await p.waitForTimeout(730);
    assert.equal(await icon(), normal);
    await p.getByTitle("Eraser (E)").click();
    await p.locator("canvas").click();
    assert.equal(await icon(), normal);
    await p.addInitScript(
      (month) => {
        Date.prototype.getMonth = () => month;
        Date.prototype.getFullYear = () => 2026;
      },
      width === 375 ? 6 : 11,
    );
    await p.goto(base + "/support");
    await p.locator(".treats").waitFor();
    await snap("tea");
    for (const n of [1, 2, 3, 4]) {
      await p.locator(".treats button").nth(n).click();
      if (width > 500) await snap("drink" + n);
    }
    await p.locator('input[maxlength="20"]').first().count();
    if (width > 500) await p.locator(".chaiCard input").nth(1).fill("Dodo");
    await p.getByRole("button", { name: /Generate/ }).click();
    await p.getByText("I’ve sent it", { exact: true }).click();
    await p.locator(".postcard").waitFor();
    if (width < 500) await p.getByLabel("Skip opening").click();
    else {
      await p.locator(".opening").waitFor();
      await p.evaluate(() =>
        document
          .querySelector(".opening")
          .getAnimations({ subtree: true })
          .forEach((a) => a.pause()),
      );
      for (const time of [480, 1030, 1630, 1990, 2230]) {
        await p.evaluate(
          (t) =>
            document
              .querySelector(".opening")
              .getAnimations({ subtree: true })
              .forEach((a) => (a.currentTime = t)),
          time,
        );
        if (process.env.SHOTS)
          await p
            .locator(".envelope")
            .screenshot({ path: process.env.SHOTS + "/frame" + time + ".png" });
      }
      await p.evaluate(() =>
        document
          .querySelector(".opening")
          .getAnimations({ subtree: true })
          .forEach((a) => a.play()),
      );
    }
    await p.locator(".revealed").waitFor();
    await snap("thanks", 300);
    const ready = p.waitForEvent("download");
    await p.getByText("Save PNG", { exact: true }).click();
    const download = await ready;
    if (process.env.SHOTS)
      await download.saveAs(process.env.SHOTS + "/poster" + width + ".png");
    if (width !== 375) {
      const pixels = () =>
        p.locator(".envelope canvas").evaluate((c) => c.toDataURL());
      const still = await pixels();
      if (width === 390) await p.locator(".secret").tap();
      else await p.locator(".secret").click();
      await p.waitForTimeout(235);
      assert.notEqual(await pixels(), still);
      await p.waitForTimeout(900);
      assert.equal(await pixels(), still);
      await p.getByLabel("Name on postcard").fill("Winter");
      await p.getByLabel("Hide my name").check();
      await snap("hidden");
    }
    await p.getByLabel("Close postcard").click();
    assert.deepEqual(errors, []);
    console.log("Pass", width);
  }
} finally {
  await b.close();
}
