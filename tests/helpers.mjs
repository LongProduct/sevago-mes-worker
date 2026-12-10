// Shared V7 test helpers: kiosk login (employee code only) and scan-first opening.

// Open a Bag from the list. Bags that need a physical scan (assigned / received
// but not started) open the Barcode Scan Modal; the scan is then simulated with
// the demo scanner button, which goes through the same path as a HID scan.
export async function openRow(page, id, cell = "") {
  await page.locator(`tr[data-id="${id}"]${cell ? " " + cell : ""}`).click();
  await page.waitForTimeout(120);
  if (await page.locator("#dialog[data-drawer=scan][open]").count()) {
    await page
      .locator(`#dialog [data-action=scan-demo][data-code="${id}"]`)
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
