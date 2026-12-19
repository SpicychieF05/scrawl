import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE_URL || "http://127.0.0.1:4173";
try {
  for (const width of [1366, 375]) {
    const p = await browser.newPage({
      viewport: { width, height: 812 },
      hasTouch: width === 375,
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const snap = async (name) => {
      await p.waitForTimeout(320);
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + "/" + name + width + ".png",
        });
    };
    await p.goto(base);
    if (width === 375) await p.getByLabel("Volume controls").tap();
    else await p.getByLabel("Volume controls").hover();
    await p.getByLabel("Master volume").fill("34");
    await snap("volume");
    await p.getByText("How to play").click();
    await p.locator(".guide").waitFor();
    await snap("guide");
    await p.keyboard.press("Escape");
    await p.goto(base + "/support");
    await p.getByLabel("Amount", { exact: true }).fill("499");
    await p.waitForTimeout(120);
    assert.equal(await p.locator(".blaster").count(), 0);
    await p.getByLabel("Amount", { exact: true }).fill("500");
    await p.locator(".blaster").waitFor();
    await p.waitForTimeout(800);
    await snap("burst");
    await p.getByText("Share on Insta").click();
    await p.locator(".shareCard img").waitFor();
    assert.equal(
      await p.locator(".shareCard img").evaluate((i) => i.naturalWidth),
      1080,
    );
    await snap("post");
    await p.goto(base + "/privacy");
    await p.getByText("connect.chirantan@gmail.com").waitFor();
    assert.deepEqual(errors, []);
    console.log("passed", width);
  }
} finally {
  await browser.close();
}
