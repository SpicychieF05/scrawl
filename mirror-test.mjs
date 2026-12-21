import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      isMobile: mobile,
      hasTouch: mobile,
      viewport: { width: mobile ? 390 : 1366, height: 820 },
    });
    p.setDefaultTimeout(3500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.BASE_URL);
    await p.getByText("Solo studio", { exact: true }).click();
    const mirror = p.getByTitle("Mirror brush (M)");
    await mirror.click();
    const canvas = p.locator("canvas"),
      frame = p.locator(".zoomFrame");
    const data = () => canvas.evaluate((c) => c.toDataURL());
    const blank = await data();
    await p.getByText("Got it", { exact: true }).click();
    const rect = await canvas.boundingBox(),
      x = rect.x + 0.3 * rect.width,
      y = rect.y + 0.31 * rect.height;
    const cdp = await p.context().newCDPSession(p);
    const touch = (type, x, y) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x === undefined ? [] : [{ x, y }],
      });
    if (mobile) {
      await touch("touchStart", x, y);
      await p.waitForTimeout(380);
      await touch("touchMove", x + 48, y + 44);
      await p.locator(".mirrorOverlay polyline").waitFor({ state: "attached" });
      await touch("touchEnd");
      await p.waitForTimeout(100);
      assert.ok((await data()) === blank, "preview left ink");
      const m = await mirror.boundingBox();
      await touch("touchStart", m.x + m.width / 2, m.y + m.height / 2);
      await p.waitForTimeout(550);
      await touch("touchEnd");
    } else {
      await p.mouse.move(x, y);
      await p.locator(".mirrorOverlay polyline").waitFor({ state: "attached" });
      assert.equal(await frame.locator("g").count(), 2);
      await mirror.click({ button: "right" });
    }
    await frame.getByText("Four-way").click();
    const grip = frame.locator(".down");
    const g = await grip.boundingBox();
    await p.mouse.move(g.x + 20, g.y + 18);
    await p.mouse.down();
    await p.mouse.move(rect.x + rect.width * 0.45, g.y + 18, { steps: 5 });
    await p.mouse.up();
    assert.ok(
      Math.abs((await grip.boundingBox()).x + 20 - rect.x - rect.width * 0.45) <
        2,
    );
    if (mobile) await touch("touchStart", x, y);
    else await p.mouse.move(x, y);
    await frame.locator("g").last().waitFor();
    const dots = await frame
      .locator("g circle:first-child")
      .evaluateAll((els) =>
        els.map((e) => [+e.getAttribute("cx"), +e.getAttribute("cy")]),
      );
    assert.equal(dots.length, 4);
    if (mobile) {
      await touch("touchMove", x + 35, y + 12);
      await touch("touchEnd");
    } else {
      await p.mouse.down();
      await p.mouse.move(x + 35, y + 12);
      await p.mouse.up();
    }
    await p.waitForTimeout(140);
    assert.ok(
      await canvas.evaluate(
        (c, dots) =>
          dots.every(
            ([x, y]) =>
              c.getContext("2d").getImageData(x, y, 1, 1).data[0] < 200,
          ),
        dots,
      ),
      "ink missed ghost",
    );
    await p.keyboard.press("Control+z");
    assert.ok(
      await canvas.evaluate((c) =>
        c
          .getContext("2d")
          .getImageData(0, 0, c.width, c.height)
          .data.every((n) => n === 255),
      ),
      "undo left ink",
    );
    await mirror.click();
    await frame.getByText("Horizontal", { exact: true }).click();
    await p.mouse.move(x, y);
    await p.mouse.wheel(0, -150);
    await p.waitForTimeout(180);
    assert.equal(await frame.locator("g").count(), 2);
    assert.ok((await canvas.boundingBox()).width > rect.width);
    await p.reload();
    await p.getByText("Solo studio", { exact: true }).click();
    await mirror.click();
    assert.equal(await p.locator(".mirrorHint").count(), 0);
    assert.deepEqual(errors, []);
    console.log("Mirror passed", mobile ? "phone" : "desktop");
    await p.close();
  }
} finally {
  await browser.close();
}
