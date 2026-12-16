import { chromium } from "playwright";
import assert from "node:assert/strict";
import jsQR from "jsqr";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const errors = [];
try {
  for (const width of [1366, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 768 },
      hasTouch: width === 390,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(6000);
    const shot = async (name) => {
      if (process.env.SHOTS) {
        await page.waitForTimeout(550);
        await page.screenshot({
          path: process.env.SHOTS + "/" + name + width + ".png",
          fullPage: true,
        });
      }
    };
    await page.goto(base);
    await shot("chaiHome");
    await page.locator(".chaiLink").click();
    await page
      .locator(".support > main .treats")
      .waitFor({ state: "attached" });
    await page.locator(".support > .genieLayer").waitFor({ state: "attached" });
    if (process.env.SHOTS) {
      await page.evaluate(() => {
        for (const a of document
          .querySelector(".support > .genieLayer")
          ?.getAnimations({ subtree: true }) || []) {
          a.pause();
          a.currentTime = 440;
        }
      });
      await page.screenshot({
        path: process.env.SHOTS + "/opening" + width + ".png",
      });
      await page.evaluate(() =>
        document
          .querySelector(".support > .genieLayer")
          ?.getAnimations({ subtree: true })
          .forEach((a) => a.play()),
      );
    }
    await page.locator(".support > .genieLayer").waitFor({ state: "detached" });
    assert.equal(page.url(), base + "/support");
    assert.equal(await page.locator("dialog").count(), 0);
    await page.reload();
    await page
      .locator(".support > main .treats")
      .waitFor({ state: "attached" });
    assert.equal(
      await page.locator(".signature").getAttribute("href"),
      "https://cm.runs-on.dev/",
    );
    await shot("support");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const amount = page.getByLabel("Amount", { exact: true });
    const generate = page.getByRole("button", { name: /Generate/ });
    for (const bad of ["0", "5001", "3.555", "1e3", "-15"]) {
      await amount.fill(bad);
      assert(await generate.isDisabled());
    }
    for (const [i, n] of [12, 25, 50, 100, 250, 500].entries()) {
      await page.locator(".treats button").nth(i).click();
      assert.equal(await amount.inputValue(), String(n));
    }
    const read = async () => {
      const href = await page.locator(".payApp").getAttribute("href");
      const pixelData = await page
        .locator(".scan>svg")
        .evaluate(async (svg) => {
          const image = new Image();
          image.src =
            "data:image/svg+xml;charset=utf-8," +
            encodeURIComponent(new XMLSerializer().serializeToString(svg));
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 520;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(image, 0, 0, 520, 520);
          return Array.from(ctx.getImageData(0, 0, 520, 520).data);
        });
      assert.equal(
        jsQR(new Uint8ClampedArray(pixelData), 520, 520)?.data,
        href,
      );
      return href;
    };
    await amount.fill("50");
    await generate.click();
    assert.equal(
      await read(),
      "upi://pay?pa=mallickchirantan@oksbi&pn=Chirantan%20Mallick&am=50.00&cu=INR&aid=uGICAgMD44dvGFQ",
    );
    await page.getByText("Edit amount").click();
    await amount.fill("123.45");
    await page.getByPlaceholder("Name or nickname").fill("Jay & Co");
    await page
      .getByPlaceholder("A little note for Chirantan")
      .fill("चाय + game #1");
    await generate.click();
    await shot("scan");
    const url = new URL(await read());
    assert.equal(url.searchParams.get("am"), "123.45");
    assert.equal(url.searchParams.get("tn"), "Jay & Co - चाय + game #1");
    await page.evaluate(() => {
      const start = Date.now();
      Date.now = () => start + 61000;
    });
    await page.locator(".timeOut").waitFor();
    assert.equal(await page.locator('a[href^="upi:"]').count(), 0);
    assert.equal(await page.locator(".scan>svg").count(), 0);
    await generate.click();
    await page.getByText("I’ve sent it", { exact: true }).click();
    await page.getByText("Shukriya, bhai!").waitFor();
    await page.close();
    console.log("Passed", width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
