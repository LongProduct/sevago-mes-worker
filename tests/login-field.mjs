// Shared Login Field: spacing, type, no clipping, no scroll, submit visible.
// Authentication, Worker Login, Đổi nhân viên, Mở khóa × Empty / Filled /
// Focused / Error × Tiêu chuẩn / Chữ lớn at 1024×600.
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright.mjs";
const engine = process.env.BROWSER || "chromium";
const url = process.env.APP_URL || "http://127.0.0.1:4173/";
const browser = await loadPlaywright()[engine].launch({
  headless: true,
  ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
});
let states = 0;
for (const mode of ["standard", "large"]) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const want =
    mode === "large" ? { label: 18, value: 32 } : { label: 16, value: 28 };
  const check = async (name) => {
    await page.waitForTimeout(350);
    const r = await page.evaluate(() => {
      const panel = document.querySelector(".login-form-panel"),
        kb = document.querySelector("#virtual-keyboard"),
        root = document.documentElement;
      return {
        fields: [...document.querySelectorAll(".login-field, .auth-field")].map(
          (f) => {
            const i = f.querySelector("input"),
              s = f.querySelector("span"),
              c = getComputedStyle(f),
              b = f.getBoundingClientRect(),
              ir = i.getBoundingClientRect(),
              sr = s.getBoundingClientRect();
            return {
              h: b.height,
              y: b.top,
              box: c.boxSizing,
              top: sr.top - b.top - 2,
              left: sr.left - b.left - 2,
              gap: ir.top - sr.bottom,
              bottom: b.bottom - ir.bottom - 2,
              label: parseFloat(getComputedStyle(s).fontSize),
              value: parseFloat(getComputedStyle(i).fontSize),
              weight: getComputedStyle(i).fontWeight,
              clipped: i.scrollHeight > i.clientHeight,
            };
          },
        ),
        scroll:
          root.scrollHeight > innerHeight ||
          root.scrollWidth > innerWidth ||
          panel.scrollHeight > panel.clientHeight,
        submit: document.querySelector(".login-submit").getBoundingClientRect()
          .bottom,
        limit:
          kb && !kb.hidden && kb.offsetHeight
            ? innerHeight - kb.offsetHeight
            : innerHeight,
      };
    });
    const L = `${mode} ${name} `;
    assert.ok(r.fields.length, L + "has a field");
    for (const f of r.fields) {
      assert.equal(f.box, "border-box", L);
      assert.ok(f.h >= 88 && f.y >= 0, L + "height / top " + JSON.stringify(f));
      for (const [k, v] of [["top", 12], ["bottom", 12], ["left", 16], ["gap", 4]])
        assert.ok(Math.abs(f[k] - v) <= 1, `${L}${k} ${f[k]}`);
      assert.deepEqual([f.label, f.value, f.weight], [want.label, want.value, "600"], L);
      assert.equal(f.clipped, false, L + "value clipped");
    }
    assert.equal(r.scroll, false, L + "no scroll");
    assert.ok(r.submit <= r.limit, `${L}submit ${r.submit} > ${r.limit}`);
    states++;
  };
  const code = async (c) => {
    for (const k of c) await page.locator(`.numpad-key[data-kp="${k}"]`).click();
  };
  const submit = () => page.locator(".login-submit").click();
  await page.goto(url);
  await page.evaluate((m) => {
    localStorage.clear();
    localStorage.setItem(
      "sevago-worker-display-v1",
      JSON.stringify({ guest: m, workers: { "06312": m } }),
    );
  }, mode);
  await page.reload();
  // Authentication Login.
  await page.locator("#auth-account").waitFor();
  await check("auth empty");
  await page.locator("#auth-account").click();
  await check("auth focused + keyboard");
  await page.locator("#auth-account").fill("worker.demo");
  await page.locator("#auth-password").fill("sai");
  await check("auth filled");
  await page.locator("#auth-password").press("Enter");
  await page.locator("#auth-error:not([hidden])").waitFor();
  await page.locator("#auth-account").click();
  await check("auth error + keyboard");
  await page.locator("#auth-password").fill("123456");
  await page.locator("#auth-password").press("Enter");
  // Worker Login.
  await page.locator("#employee-code").waitFor();
  await check("worker empty");
  await code("99999");
  await check("worker filled");
  await submit();
  await page.locator(".login-field.has-error").waitFor();
  await check("worker error");
  await page.locator("#employee-code").fill("");
  await code("06312");
  await submit();
  // Đổi nhân viên.
  await page.locator("[data-action=switch]").first().click();
  await page.locator("#employee-code").waitFor();
  await page.locator("#employee-code").focus();
  await check("switch focused");
  await code("06312");
  await submit();
  await page.locator("[data-action=switch]").first().waitFor();
  // Mở khóa.
  await page.evaluate(() => {
    const key = Sevago.Core.KEY,
      s = JSON.parse(localStorage.getItem(key));
    s.auth.locked = true;
    localStorage.setItem(key, JSON.stringify(s));
  });
  await page.reload();
  await page.locator("form[data-form=unlock]").waitFor();
  await check("lock empty");
  await code("99999");
  await submit();
  await page.locator(".login-field.has-error").waitFor();
  await check("lock error");
  assert.deepEqual(errors, []);
  await page.close();
}
await browser.close();
console.log(`PASS login-field ${engine}: ${states} states, 12/16 padding, gap 4, ≥ 88px, no clipping, no scroll, submit visible at 1024×600.`);
