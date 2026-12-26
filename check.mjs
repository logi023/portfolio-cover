import { chromium } from "playwright";

import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage();
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 120));
  });
  await page.route("**/*", async (r) => {
    const path = decodeURIComponent(new URL(r.request().url()).pathname);
    assert(path.startsWith(prefix));
    const f =
      "docs/" +
      path.slice(prefix.length) +
      (path.endsWith("/") ? "index.html" : "");
    try {
      await r.fulfill({ path: f });
    } catch {
      console.log(f);
      await r.abort();
    }
  });
  const name = process.argv[2] ?? "portfolio-cover";
  const prefix = name.endsWith(".github.io") ? "/" : "/" + name + "/";
  const home = "http://localhost" + prefix;
  {
    await page.goto(home);
    await page.waitForSelector("#hero.ready", { timeout: 4000 });
    const sizes = [];
    for (const width of [1920, 1440, 1024, 768, 761, 760, 721, 720, 390]) {
      await page.setViewportSize({ width, height: width > 800 ? 900 : 844 });
      await page.waitForTimeout(120);
      sizes.push(
        await page.evaluate(() => [
          document.documentElement.scrollWidth - innerWidth,
          ...["#intro", "#projects", "#contact", "#hero"].map(
            (s) => document.querySelector(s).offsetHeight,
          ),
        ]),
      );
    }
    assert(sizes.every(([overflow]) => overflow === 0));
  }
  await page.click(".menu-btn", { timeout: 2000 });
  await page.click('a[href="#projects"]', { timeout: 2000 });
  await page.locator(".project-item").nth(2).scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await page.locator(".project-item").nth(2).click({ timeout: 3000 });
  await page.waitForURL("**/projects/3/");
  await page.waitForTimeout(300);
  await page.click("footer a");
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => scrollY), before);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('a[href="#projects"]');
  await page.locator(".project-item").first().focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.locator("#current").innerText(), "02");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(250);
  assert.equal(await page.locator(".project-item:visible").count(), 6);
  for (let i = 1; i <= 6; i++) {
    await page.goto(home + "project.html?id=" + i);
    await page.waitForURL("**/projects/" + i + "/");
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const image of await page.locator(".study img, .cover img").all()) {
        await image.scrollIntoViewIfNeeded();
        await image.evaluate((el) => el.decode());
        assert(
          await image.evaluate(
            (el) =>
              Math.abs(
                (el.width * el.naturalHeight) / el.naturalWidth - el.height,
              ) < 2,
          ),
        );
      }
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (i === 2) assert.equal(await page.locator(".cover img").count(), 3);
    }
  }
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...args) {
      return t.includes("webgl") ? null : get.call(this, t, ...args);
    };
  });
  await page.goto(home);
  await page.waitForSelector("#hero.ready", { timeout: 4000 });
  assert(
    await page.evaluate(
      () => !!document.querySelector("#fluid").getContext("2d"),
    ),
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
