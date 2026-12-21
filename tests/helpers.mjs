// Shared V7 test helpers: kiosk login (employee code only) and scan-first opening.

// Open a Bag from the list. Bags that need a physical scan (assigned / received
// but not started) open the Barcode Scan Modal; the scan is then simulated with
// the demo scanner button, which goes through the same path as a HID scan.
export async function openRow(page, id, cell = "") {
  const row = page.locator(`:is(tr,.bag-task)[data-id="${id}"]`);
  if (await row.evaluate(el => el.classList.contains("bag-task")))
    await row.locator(".task-open").click();
  else await (cell ? row.locator(cell) : row).click();
  await page.waitForTimeout(120);
  if (await page.locator("#dialog[data-drawer=scan][open]").count()) {
    await page
      .locator(`:is(#dialog,.scanner-demo-panel) [data-action=scan-demo][data-code="${id}"]`)
      .first()
      .click();
    await page.waitForTimeout(200);
  }
}

// Quick Receive opens the scan modal; this goes on to the waiting-Bag list.
export async function openIncomingList(page) {
  if (await page.locator("#dialog[data-drawer=scan][open]").count())
    await page.locator("#dialog [data-action=scan-open-list]").click();
}

// HID scanner simulation: fast keystrokes + Enter with focus off any input.
export async function hidScan(page, code) {
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.keyboard.type(code, { delay: 5 });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
}

// Layer 01 · Authentication Login (demo account) → lands on Worker Login.
// No-op when the Worker Login / app is already shown.
export async function systemLogin(
  page,
  account = "worker.demo",
  password = "123456",
  // Existing suites exercise the synthetic B4 station. Keep that setup
  // explicit now that a fresh user demo starts on the Wax reference dataset.
  testStation = "B4",
) {
  await page
    .locator("#auth-account, #employee-code, #bag-rows")
    .first()
    .waitFor();
  if (!(await page.locator("#auth-account").count())) return;
  await page.locator("#auth-account").fill(account);
  await page.locator("#auth-password").fill(password);
  await page.locator(".auth-form .login-submit").click();
  await page.locator("#employee-code").waitFor();
  if (testStation) {
    const changed = await page.evaluate((wc) => {
      const key = Sevago.Core.KEY,
        s = JSON.parse(localStorage.getItem(key));
      if (!s || Sevago.Core.station(s).wc === wc) return false;
      s.settings.device = { ...Sevago.Mock.stations[wc] };
      s.settings.deviceWc = wc;
      delete s.settings.deviceSeat;
      s.settings.model = wc === "B4" ? "HUMAN_MACHINE" : "HUMAN_ONLY";
      localStorage.setItem(key, JSON.stringify(s));
      return true;
    }, testStation);
    if (changed) {
      await page.reload();
      await page.locator("#employee-code").waitFor();
    }
  }
}

// Full login: system account (if needed) + employee code.
export async function login(page, code = "06312") {
  await systemLogin(page);
  await page.locator("[name=employee]").fill(code);
  await page.locator(".login-form button[type=submit]").click();
  await page.locator("#bag-rows").waitFor();
}

// Business actions without a header entry point (Khóa màn hình, Đổi ca):
// the logic is kept, so tests trigger the same app action directly.
export async function runAction(page, action) {
  await page.evaluate((a) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.action = a;
    b.hidden = true;
    document.body.append(b);
    b.click();
    b.remove();
  }, action);
  await page.waitForTimeout(150);
}

// Inline product viewer: horizontal swipe at fit size (no paging buttons).
export async function swipeProductImage(page, direction = 1) {
  const stage = page.locator('[data-media-stage]');
  const rect = await stage.boundingBox();
  const start = direction > 0 ? .78 : .22, end = direction > 0 ? .22 : .78;
  await page.mouse.move(rect.x + rect.width * start, rect.y + rect.height * .5);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * end, rect.y + rect.height * .5, { steps: 8 });
  await page.mouse.up();
  await page.locator('[data-product-photo]').evaluate(img => img.decode());
}
