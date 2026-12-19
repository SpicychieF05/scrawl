import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const host = await browser.newPage(),
    guest = await browser.newPage();
  for (const [p, name] of [
    [host, "Alex"],
    [guest, "Tara"],
  ]) {
    p.setDefaultTimeout(16000);
    await p.goto(
      p === host ? process.env.BASE_URL || "http://127.0.0.1:4173" : host.url(),
    );
    await p.getByPlaceholder("Enter your name").fill(name);
    await p
      .getByText(p === host ? "Create room" : "Join room", { exact: true })
      .click();
    await p.getByText("Game lobby").waitFor();
  }
  for (let i = 0; i < 2; i++)
    await host.locator(".option").first().locator("button").first().click();
  const start = () => host.getByText("Start game").click();
  await start();
  await host.getByText("Choose a word").waitFor();
  await guest.locator("header").getByText("Leave").click();
  await guest.locator("dialog").getByText("Leave", { exact: true }).click();
  await host.getByText("Last player in the room").waitFor();
  for (const p of [host, guest])
    assert.equal(
      await p.evaluate(() => localStorage.getItem("scrawl.firstGamePrompt")),
      null,
    );
  console.log("No early exit prompt");
  await host.getByText("Play again").click();
  await guest.goto(host.url());
  await guest.getByText("Join room", { exact: true }).click();
  await guest.getByText("Game lobby").waitFor();
  for (let i = 0; i < 2; i++) {
    await start();
    for (const [a, b] of [
      [host, guest],
      [guest, host],
    ]) {
      const choice = a.locator(".wordMenu > button.big").first();
      const word = await choice.innerText();
      await choice.click();
      await b.getByPlaceholder("Type a guess…").fill(word);
      await b.getByPlaceholder("Type a guess…").press("Enter");
    }
    await host.getByText("Game over!").waitFor();
    if (i === 0) {
      const popup = host.locator(".firstGame");
      await popup.waitFor();
      await host.locator(".dismissGame").click();
      await host.waitForTimeout(240);
      if (process.env.SHOTS)
        await host.screenshot({ path: process.env.SHOTS + "/fold.png" });
      await popup.waitFor({ state: "detached" });
      await guest.locator(".dismissGame").click();
      await guest.locator(".firstGame").waitFor({ state: "detached" });
      await host.getByText("Play again").click();
    } else {
      for (const p of [host, guest]) {
        await p.getByText("Game over!").waitFor();
        assert.equal(await p.locator(".firstGame").count(), 0);
      }
      console.log("No repeated prompt on completed rematch");
    }
  }
} finally {
  await browser.close();
}
