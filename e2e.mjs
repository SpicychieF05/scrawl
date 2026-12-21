import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors = [];
const snap = async (p, name) => {
  if (process.env.SHOTS) {
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(950);
    await p.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
  }
};
try {
  for (const [width, height] of [
    [1536, 730],
    [375, 812],
  ]) {
    const solo = await browser.newPage({
      viewport: { width, height },
      hasTouch: width === 375,
    });
    await solo.goto(process.env.BASE_URL || "http://127.0.0.1:4173");
    await solo.getByText("Solo studio", { exact: true }).click();
    await snap(solo, width === 375 ? "phoneSolo" : "desktopSolo");
    const box = await solo.locator("canvas").boundingBox();
    console.log("Solo dimensions", box);
    assert(box.width > width * 0.55 && box.height > height * 0.44);

    const canvas = solo.locator("canvas");
    const x = box.x + box.width * 0.35,
      y = box.y + box.height * 0.6;
    const blank = await canvas.evaluate((c) => c.toDataURL());
    if (width === 375) {
      const cd = await solo.context().newCDPSession(solo);
      const pinch = (type, r) =>
        cd.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: r
            ? [
                { x: x - r, y, id: 1 },
                { x: x + r, y, id: 2 },
              ]
            : [],
        });
      await pinch("touchStart", 24);
      await pinch("touchMove", 50);
      await pinch("touchEnd", 0);
    } else {
      await solo.mouse.move(x, y);
      await solo.mouse.wheel(0, -300);
    }
    await solo.locator(".zoomReset").waitFor({ timeout: 4000 });
    const after = await canvas.boundingBox();
    assert(after.width > box.width * 1.5);
    assert(Math.abs(after.x + after.width * 0.35 - x) < 3);
    assert(Math.abs(after.y + after.height * 0.6 - y) < 3);
    assert(
      blank === (await canvas.evaluate((c) => c.toDataURL())),
      "gesture drew ink",
    );
    if (width === 375) await solo.touchscreen.tap(x, y);
    else await solo.mouse.click(x, y);
    assert(
      await canvas.evaluate(
        (c) =>
          c.getContext("2d").getImageData(280, Math.floor(c.height * 0.6), 1, 1)
            .data[0] < 100,
      ),
    );
    await solo.locator(".zoomReset").click();
    assert(Math.abs((await canvas.boundingBox()).width - box.width) < 1);
    await solo.close();
  }
  const users = [];
  for (const name of ["Mallik", "Tanvi", "Jack"]) {
    const p = await browser.newPage(
      name === "Jack"
        ? {
            viewport: { width: 375, height: 812 },
            hasTouch: true,
            isMobile: true,
          }
        : { viewport: { width: 1366, height: 768 } },
    );
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.setDefaultTimeout(15000);
    await p.goto(
      users[0]?.url() || process.env.BASE_URL || "http://127.0.0.1:4173",
    );
    if (!users.length) await snap(p, "home");
    if (users.length) {
      await p.getByText("Customize", { exact: true }).click();
      await p
        .getByText(users.length === 1 ? "Kitty" : "Bear", { exact: true })
        .click();
      await p.getByText("Done", { exact: true }).click();
    }
    await p.getByPlaceholder("Enter your name").fill(name);
    await p
      .getByText(users.length ? "Join room" : "Create room", { exact: true })
      .click();
    await p.getByText("Game lobby").waitFor();
    users.push(p);
  }
  const [a, b, c] = users;
  for (const page of [a, c]) {
    const box = page.locator(".roomShare");
    await page.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: async (value) => (window.copied = value) },
      }),
    );
    await box.getByLabel("Copy invite link").click();
    assert.equal(await page.evaluate(() => window.copied), page.url());
    await box.getByLabel("Copy room code").click();
    assert.equal(
      await page.evaluate(() => window.copied),
      page.url().split("/").pop(),
    );
  }
  console.log("Link and code verified");
  for (const page of [a, b]) {
    await page
      .locator(".kickTarget")
      .last()
      .click({ button: "right", delay: 880 });
    if (page === a) await b.locator(".boot").waitFor();
  }
  await c.locator(".trial").waitFor();
  assert.equal(await c.locator(".trial button").count(), 0);
  await b.locator(".trial").getByRole("button", { name: "Don’t" }).click();
  await a.locator(".trial").waitFor({ state: "detached" });
  console.log("Vote and veto verified");
  await a.locator(".option").first().locator("button").first().click();
  await a.locator(".option").first().locator("button").first().click();
  await a.locator(".option").nth(2).locator("button").last().click();
  await b.getByText("20s", { exact: true }).waitFor();
  await b
    .locator(".option")
    .first()
    .locator("strong")
    .filter({ hasText: /^1$/ })
    .waitFor();
  await a.locator("summary").click();
  await a.getByText("Fruits", { exact: true }).click();
  await b.getByText("Fruits", { exact: true }).waitFor();
  await a.locator("summary").click();
  await a.locator('[aria-label="Room creator"]').waitFor();

  await a.locator(".reactButton").click({ delay: 550 });
  await a.locator(".expressions").waitFor();
  await snap(a, "reactions");
  await a.getByRole("button", { name: "Angry", exact: true }).click();
  await b.locator('[data-mood="Angry"]').waitFor();
  await snap(c, "mobileLobby");
  await snap(a, "lobby");
  const options = a.locator(".option").filter({ hasText: "Word choices" });
  for (let n = 4; n <= 6; n++) {
    await options.locator("button").last().click();
    await options.getByText(String(n), { exact: true }).waitFor();
  }
  await a.getByText("Start game").click();
  const guess = async (p, text) => {
    if (p === c && (await p.locator(".chatFab").isVisible())) {
      await p.locator(".chatFab").tap();
      await p.waitForTimeout(350);
      assert(
        await p
          .locator(".chat input")
          .evaluate((el) => el === document.activeElement),
      );
      await snap(p, "openChat");
      await p.setViewportSize({ width: 375, height: 432 });
      await p.waitForTimeout(300);
      const area = await p.locator("canvas").boundingBox();
      const input = await p.locator(".chat input").boundingBox();
      assert(area.y + area.height < input.y && input.y + input.height <= 432);
      await p.setViewportSize({ width: 375, height: 812 });
    }
    const i = p.locator(".chat input");
    await i.fill(text);
    await i.press("Enter");
  };
  const pixels = (p) => p.locator("canvas").evaluate((c) => c.toDataURL());
  for (const artist of users) {
    const [first, last] = users.filter((p) => p !== artist);
    const word = await artist
      .locator(".wordMenu > button.big")
      .first()
      .innerText();
    assert.equal(await artist.locator(".wordMenu > button.big").count(), 6);
    await artist.locator(".wordMenu > button.big").first().click();
    const canvas = artist.locator("canvas");
    await canvas.waitFor();
    await snap(artist, artist === c ? "mobileDraw" : "drawing");
    assert(
      await artist.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (artist === a) {
      await c.locator(".chatOpen").waitFor();
      await c.locator(".hideChat").tap();
      await c.locator(".chatFab").waitFor();
      const speaker = b.getByLabel("Volume controls");
      await speaker.hover();
      const slider = b.getByLabel("Master volume");
      await slider.waitFor();
      await speaker.click();
      await b.waitForFunction(
        () => document.activeElement === document.querySelector(".chat input"),
      );
      await speaker.click();
      await slider.click();
      await b.waitForFunction(
        () => document.activeElement === document.querySelector(".chat input"),
      );
      await b.locator("canvas").click();
      await b.waitForFunction(
        () => document.activeElement === document.querySelector(".chat input"),
      );
      await artist.keyboard.down("F2");
      await artist.locator(".showKeys").waitFor();
      await snap(artist, "bindings");
      await artist.keyboard.up("F2");
      await artist.locator(".showKeys").waitFor({ state: "detached" });
      await artist.keyboard.press("Shift+0");
      assert.equal(
        await artist.locator(".palette .selected").getAttribute("data-key"),
        "⇧0",
      );
      await artist.keyboard.press("u");
      assert.equal(
        await artist.locator(".sizes .active").getAttribute("data-key"),
        "U",
      );
      await artist.keyboard.press("w");
      await artist.locator("input[type=color]").fill("#aa37cf");
      for (const [i, key] of [..."pbna"].entries()) {
        await artist.keyboard.press(key);
        const bounds = await canvas.boundingBox();
        await artist.mouse.move(bounds.x + 25, bounds.y + 40 + i * 50);
        await artist.mouse.down();
        await artist.mouse.move(bounds.x + 135, bounds.y + 40 + i * 50, {
          steps: 8,
        });
        await artist.mouse.up();
      }
      await first.waitForFunction(
        () =>
          document
            .querySelector("link[rel=icon]")
            ?.href.startsWith("data:image/png"),
        undefined,
        { timeout: 2500 },
      );
      await artist.waitForTimeout(400);
      await artist.getByTitle("Mirror brush (M)").click({ button: "right" });
      await artist.locator(".mirrorPanel").getByText("Four-way").click();
      await canvas.click({ position: { x: 155, y: 100 } });
      await artist.waitForTimeout(350);
      assert.equal(await first.locator(".mirrorOverlay").count(), 0);
      const before = await pixels(artist);
      assert(before === (await pixels(first)), "new ink sync");
      await artist.keyboard.press("e");
      const bounds = await canvas.boundingBox();
      await artist.mouse.move(bounds.x + 70, bounds.y + 40);
      await artist.mouse.down();
      await artist.waitForTimeout(650);
      await artist.mouse.up();
      assert(before !== (await pixels(artist)), "hold removed line");
      assert((await pixels(artist)) === (await pixels(first)), "hold sync");
      await artist.keyboard.press("Control+z");
      await artist.waitForTimeout(300);
      assert(before === (await pixels(first)), "restore line");
    }
    if (artist === c) {
      await artist.locator(".artistChatSlot .chatFab").tap();
      await artist.locator(".hideChat").tap();
      await artist.getByTitle("Paintball (A)").tap();
      await canvas.tap();
      await artist.waitForTimeout(250);
      assert(
        (await pixels(artist)) === (await pixels(first)),
        "touch paintball",
      );
    }
    const box = await canvas.boundingBox();
    await artist.keyboard.press("m");
    await artist.mouse.move(box.x + 35, box.y + 45);
    await artist.mouse.down();
    await artist.mouse.move(box.x + 160, box.y + 150, { steps: 8 });
    await artist.mouse.up();
    await artist.keyboard.press("6");
    await artist.keyboard.press("g");
    await canvas.click();
    await artist.waitForTimeout(300);
    assert.equal(
      (await pixels(first)) === (await pixels(artist)),
      true,
      "fill mismatch",
    );
    await artist.keyboard.press("Control+z");
    await artist.waitForTimeout(250);
    assert.equal(
      (await pixels(first)) === (await pixels(artist)),
      true,
      "undo mismatch",
    );
    await guess(first, "wrongguess");
    await first.locator(".feed .wrong").waitFor();
    if (word.length >= 2) {
      await guess(first, word + "x");
      await first.getByText("So close!", { exact: false }).waitFor();
      assert.equal(
        await last.getByText("So close!", { exact: false }).count(),
        0,
      );
    }
    await guess(first, word);
    await first.getByText("Artist chat").waitFor();
    await first.locator(".feed .correct").waitFor();
    await first.locator(".gold").waitFor();
    if (artist === a) await snap(first, "gold");
    await guess(first, "private note");
    await artist
      .getByText("private note", { exact: false })
      .waitFor({ state: "attached" });
    assert.equal(
      await last.getByText("private note", { exact: false }).count(),
      0,
    );
    if (artist === a) {
      await first.reload();
      await first.getByText("Artist chat").waitFor();
      await first.waitForTimeout(400);
      assert.equal(
        (await pixels(first)) === (await pixels(artist)),
        true,
        "reload mismatch",
      );
    }
    await guess(last, word);
    await first.locator(".votes button").first().click();
    await artist
      .locator(".votes button")
      .first()
      .getByText("1")
      .or(artist.locator(".votes button").first().filter({ hasText: "1" }))
      .waitFor();
    console.log("Passed turn", word);
  }
  await a.getByText("Game over!").waitFor();

  await Promise.all(
    users.map(async (p) => {
      const close = p.locator(".firstGame>.firstCard .dismissGame");
      await close.waitFor();
      assert(await close.isDisabled());
      await p.keyboard.press("Escape");
      assert(await close.isVisible());
      assert.equal(
        await p.locator(".firstGame .payApp").getAttribute("href"),
        "/support",
      );
      if (p !== b) await snap(p, p === c ? "firstMobile" : "firstDesktop");
      await p.waitForTimeout(2500);
      assert(await close.isDisabled());
      await close.click();
      await p.locator(".firstGame").waitFor({ state: "detached" });
      assert(await p.locator(".resultsDock").isVisible());
    }),
  );
  await b.reload();
  await b.getByText("Game over!").waitFor();
  assert.equal(await b.locator(".firstGame").count(), 0);
  await a.getByText("Share match", { exact: true }).click();
  await a.locator(".shareCard img").waitFor();
  await snap(a, "matchShare");
  await a.keyboard.press("Escape");
  const ready = a.waitForEvent("download");
  await a.getByText("Save highlight sheet").click();
  const png = await ready;
  assert.equal(png.suggestedFilename(), "Scrawl-favorites.png");
  assert.equal(await png.failure(), null);
  await a.getByText("Gallery (3)").click();
  await a.getByText("Replay", { exact: true }).waitFor();
  await a.keyboard.press("Escape");
  await a.getByText("Play again").click();
  await b.getByText("Game lobby").waitFor();
  assert.deepEqual(errors, []);
  console.log("Passed three-player game");
} finally {
  await browser.close();
}
