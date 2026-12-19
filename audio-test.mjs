import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const mobile of [false, true]) {
    const p = await b.newPage({
      hasTouch: mobile,
      isMobile: mobile,
      viewport: { width: mobile ? 390 : 1366, height: 820 },
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.audioTest = { shots: 0, loops: 0, contexts: 0 };
      const C = window.AudioContext;
      window.AudioContext = class extends C {
        constructor(...args) {
          super(...args);
          audioTest.contexts++;
        }
      };
      const proto = AudioBufferSourceNode.prototype,
        orig = proto.start,
        stop = proto.stop;
      proto.start = function (...args) {
        if (this.loop) audioTest.loops++;
        else audioTest.shots++;
        return orig.apply(this, args);
      };
      proto.stop = function (...args) {
        if (this.loop) audioTest.loops--;
        return stop.apply(this, args);
      };
    });
    const stats = () => p.evaluate(() => window.audioTest);
    await p.goto(process.env.BASE_URL);
    const solo = p.getByText("Solo studio", { exact: true });
    await solo.waitFor();
    assert.equal((await stats()).contexts, 0);
    await solo.click();
    await p.waitForTimeout(350);
    const before = await stats();
    assert.equal(before.shots, 1);
    const pen = p.getByTitle("Pencil (N)");
    await pen.hover();
    await p.waitForTimeout(150);
    assert.equal((await stats()).shots, before.shots + (mobile ? 0 : 1));
    await pen.focus();
    await pen.press("Enter");
    assert.equal((await stats()).shots, before.shots + (mobile ? 1 : 2));
    const canvas = await p.locator("canvas").boundingBox();
    await p.mouse.move(canvas.x + 50, canvas.y + 60);
    await p.mouse.down();
    await p.mouse.move(canvas.x + 110, canvas.y + 90, { steps: 5 });
    assert.equal((await stats()).loops, 0);
    await p.mouse.up();
    assert.equal((await stats()).loops, 0);
    const mute = p.getByLabel("Volume controls");
    const n = (await stats()).shots;
    await mute.hover();
    await p.waitForTimeout(230);
    assert.equal((await stats()).shots, n);
    if (mobile) await mute.tap();
    else await p.getByLabel("Master volume").waitFor();
    await p.locator(".soundControl button").evaluate((b) => {
      if (b.parentElement.querySelectorAll("button").length !== 1)
        throw Error("extra mute button");
    });
    if (mobile) await p.getByLabel("Master volume").fill("0");
    else await mute.click();
    const afterOpen = (await stats()).shots;
    await p.getByTitle("Brush (B)").click();
    assert.equal((await stats()).shots, afterOpen);
    assert.equal((await stats()).contexts, 1);
    await p.reload();
    await solo.click();
    assert.equal((await stats()).shots, 0);
    await mute.press("ArrowDown");
    const slider = p.getByLabel("Master volume");
    await slider.press("ArrowRight");
    assert.equal((await stats()).shots, 1);
    assert.equal(await p.evaluate(() => localStorage.volume), "1");
    await p.goto(process.env.BASE_URL);
    await p.locator(".botEntry").click();
    await p.waitForTimeout(240);
    const atOpen = (await stats()).shots;
    const choice = p.locator(".choice>button").first();
    await choice.click();
    assert.equal((await stats()).shots, atOpen + 1);
    await p.locator(".choice dialog[open]").getByText("High").click();
    await p.waitForTimeout(240);
    assert.equal((await stats()).shots, atOpen + 2);
    await choice.click();
    await p.keyboard.press("Escape");
    await p.waitForTimeout(240);
    assert.equal((await stats()).shots, atOpen + 4);
    await p.getByText("Start bot match").click();
    await p
      .getByText("Choose a word", { exact: true })
      .waitFor({ timeout: 8500 });
    await p.locator(".stage .center button.big").first().click();
    const clock = p.locator(".roundClock");
    await p.waitForFunction(
      () => document.querySelector(".roundClock")?.textContent === "40s",
    );
    assert.equal(
      await clock.evaluate((el) => el.style.transform),
      "scale(1.5)",
    );
    await p.evaluate(() => {
      const now = Date.now;
      Date.now = () => now() + 39000;
    });
    await p.waitForFunction(
      () => document.querySelector(".roundClock")?.textContent === "1s",
    );
    await p.waitForTimeout(245);
    const bounds = await clock.boundingBox(),
      word = await p.locator(".status strong").boundingBox();
    assert.equal(
      await clock.evaluate((el) => el.style.transform),
      "scale(2.5)",
    );
    assert.ok(
      bounds.x >= word.x + word.width - 1 &&
        bounds.x + bounds.width <= p.viewportSize().width,
      JSON.stringify({ word, bounds }),
    );
    await p.goto(process.env.BASE_URL);
    const gear = p.getByRole("button", { name: "Settings", exact: true });
    const options = [
      "Canvas hover sounds",
      "Countdown ticks",
      "Magnify canvas tools",
      "Open mobile chat automatically",
      "Animated reactions",
    ];
    await gear.click();
    for (const name of options) {
      const toggle = p.getByRole("switch", { name, exact: true });
      assert.ok(await toggle.isChecked(), name);
      await toggle.click();
    }
    await p.reload();
    await gear.click();
    for (const name of options) {
      assert.equal(
        await p.getByRole("switch", { name, exact: true }).isChecked(),
        false,
        name,
      );
    }
    await p.keyboard.press("Escape");
    await solo.click();
    await p.waitForTimeout(350);
    const quiet = await stats();
    await pen.hover();
    await p.waitForTimeout(150);
    assert.equal((await stats()).shots, quiet.shots);
    assert.equal(
      await pen.evaluate((el) => el.style.getPropertyValue("--dock")),
      "",
    );
    assert.deepEqual(errors, []);
    console.log("Audio pass", mobile ? "mobile" : "desktop");
    await p.close();
  }
} finally {
  await b.close();
}
