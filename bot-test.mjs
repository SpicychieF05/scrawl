import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("websocket", (s) => errors.push(s.url()));
  const snap = async (n) => {
    await p.waitForTimeout(450);
    if (process.env.SHOTS)
      await p.screenshot({ path: process.env.SHOTS + "/" + n + ".png" });
  };
  await p.addInitScript(() => {
    localStorage.setItem("scrawl.firstGamePrompt", "1");
    const old = Date.now;
    window.skip = 0;
    Date.now = () => old() + window.skip;
  });
  const jump = async (n) => {
    await p.evaluate((n) => (window.skip += n), n);
    await p.waitForTimeout(320);
  };
  await p.goto(process.env.BASE_URL || "http://127.0.0.1:4173");
  await p.waitForTimeout(1150);
  await snap("newhome");
  await p.locator(".botEntry").click();
  await p.getByText("3 bots", { exact: true }).click();
  await snap("setup");
  await p.getByText("Start bot match").click();
  await p.locator(".player").nth(3).waitFor();
  assert.equal(await p.locator(".roomShare").count(), 0);
  await jump(3300);
  await p.locator(".center button.big").first().click();
  const canvas = p.locator("canvas");
  await canvas.waitFor();
  for (const group of [
    ".palette button",
    ".sizes button",
    ".toolbar>.row>button",
  ]) {
    await p.locator(group).first().hover();
    await p.waitForTimeout(250);
    for (const other of [
      ".palette button",
      ".sizes button",
      ".toolbar>.row>button",
    ])
      if (group !== other)
        assert(
          await p
            .locator(other)
            .evaluateAll((els) =>
              els.every(
                (el) => Number(el.style.getPropertyValue("--dock") || 1) === 1,
              ),
            ),
        );
  }
  assert.equal(
    await p
      .locator(".palette .selected")
      .evaluate((el) => getComputedStyle(el).borderRadius),
    "50%",
  );
  const rect = await canvas.boundingBox();
  await p.mouse.move(rect.x + 50, rect.y + 80);
  await p.mouse.down();
  await p.mouse.move(rect.x + 200, rect.y + 140, { steps: 25 });
  await p.mouse.up();
  await p.waitForTimeout(300);
  await jump(8500);
  await snap("guesses");
  if (!(await p.locator(".votes").isVisible())) await jump(41000);
  for (let turn = 0; turn < 3; turn++) {
    await p.locator(".votes").waitFor();
    await jump(8500);
    await jump(turn === 1 ? 20000 : 1800);
    await canvas.waitFor();
    await jump(15000);
    if (!turn) await snap("botdraw");
    assert(
      await canvas.evaluate((el) =>
        el
          .getContext("2d")
          .getImageData(0, 0, el.width, el.height)
          .data.some((n) => n < 190),
      ),
    );
    await jump(41000);
  }
  await jump(8500);
  await p.getByText("Game over!").waitFor();
  await p.getByText("Play again").click();
  await jump(3300);
  await p.locator(".center button.big").first().waitFor();
  await p.locator("header").getByText("Leave").click();
  await p.locator("dialog").getByText("Leave", { exact: true }).click();
  await p.setViewportSize({ width: 375, height: 812 });
  await snap("phonehome");
  await p.locator(".botEntry").click();
  await snap("phonesetup");
  assert.deepEqual(errors, []);
  console.log("Bot match, replay, leave and isolated hover passed");
} finally {
  await browser.close();
}
