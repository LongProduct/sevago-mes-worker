// Drawer-only gallery sizing and read-only behavior; Detail and Preview stay independent.
import assert from 'node:assert/strict';
import {loadPlaywright} from './playwright.mjs';
import {systemLogin,openRow} from './helpers.mjs';
const engine=process.env.BROWSER || 'chromium';
const browser=await loadPlaywright()[engine].launch({headless:true});
const page=await browser.newPage({viewport:{width:1024,height:600}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>m.type()==='error'&&errors.push(m.text()));
const key='sevago-mes-worker-demo-v3';
await page.goto(process.env.APP_URL || 'http://127.0.0.1:4173/');
await systemLogin(page,'worker.demo','123456',null);
await page.locator('#employee-code').fill('06312');
await page.locator('.login-submit').click();
await page.locator('#bag-rows').waitFor();
const snapshot=()=>page.evaluate(k=>JSON.stringify(JSON.parse(localStorage.getItem(k)).bags),key);
const rects=()=>page.locator('.execution-product .image-slot').evaluate(e=>({html:e.innerHTML,w:e.clientWidth,h:e.clientHeight}));
let count=0;
for(const [w,h] of [[1024,600],[1280,720],[1366,768],[1920,1080]]) {
  await page.setViewportSize({width:w,height:h});
  // Multiple images, one square, one portrait, missing and broken.
  for(const suffix of ['01935','01842','01787','01249','01208']) {
    const id=`K6F-F1821736-${suffix}`;
    if(await page.locator('[data-action=clear-search]').isVisible())
      await page.locator('[data-action=clear-search]').click();
    await openRow(page,id);
    await page.waitForTimeout(200);
    const immutable=await snapshot(),detail=await rects();
    await page.locator('[data-action=info]').first().click();
    await page.waitForTimeout(350);
    const row=page.locator('.bag-info-media');
    const m=await row.evaluate(e=>{
      const slot=e.querySelector('[data-gallery-variant=drawer]'), zoom=slot.querySelector('.product-zoom'),svg=zoom?.querySelector('svg');
      const r=x=>x?.getBoundingClientRect().toJSON();
      return {slot:r(slot),zoom:r(zoom),svg:r(svg),image:!!slot.querySelector('img'),ready:slot.dataset.mediaState==='ready',fit:slot.querySelector('img')&&getComputedStyle(slot.querySelector('img')).objectFit,overflow:getComputedStyle(slot).overflow,radius:getComputedStyle(slot).borderRadius,caption:r(e.querySelector('.bag-info-media-caption')),label:e.querySelector('.product-photo-label'),rowOverflow:e.scrollWidth>e.clientWidth+1,dialogOverflow:document.querySelector('#dialog .dialog-body').scrollWidth>document.querySelector('#dialog .dialog-body').clientWidth+1};
    });
    assert.equal(m.slot.width,112); assert.equal(m.slot.height,112);
    assert.equal(m.overflow,'hidden');assert.equal(m.radius,'8px');assert.equal(m.label,null);
    assert.ok(m.caption.left>=m.slot.right+11);
    assert.ok(!m.rowOverflow&&!m.dialogOverflow);
    if(!['01249','01208'].includes(suffix)) {
      assert.ok(m.ready);assert.equal(m.fit,'contain');
      assert.equal(m.zoom.width,44);assert.equal(m.zoom.height,44);
      assert.equal(m.svg.width,20);assert.equal(m.svg.height,20);
      assert.ok(m.zoom.right<=m.slot.right&&m.zoom.bottom<=m.slot.bottom);
      assert.match(await row.innerText(),/Ảnh mẫu Demo/);assert.match(await row.innerText(),/Mauro Cateb · CC BY-SA/);
      await row.locator('[data-action=product-image]').click();
      await page.locator('.image-viewer-photo').evaluate(e=>e.decode());
      if(suffix==='01935') {
        await page.locator('[data-action=image-next]').click();
        assert.match(await page.locator('.image-viewer-count').innerText(),/2 \/ 2/);
      }
    } else {
      assert.ok(!m.ready);assert.match(await row.innerText(),/Chưa có hình ảnh/);
    }
    await page.locator('#dialog .dialog-head [data-action=close]').click();
    assert.deepEqual(await rects(),detail,'Detail image markup and dimensions unchanged');
    assert.equal(await snapshot(),immutable,'Bag states, timers and audit events unchanged');
    if(suffix==='01935'&&w===1024) {
      await page.locator('[data-action=info]').first().click();await page.waitForTimeout(350);
      await page.screenshot({path:`/tmp/drawer-gallery-fixed-${engine}.png`});
      await page.locator('#dialog .dialog-head [data-action=close]').click();
    }
    await page.locator('[data-action=back]').first().click();count++;
  }
}
assert.deepEqual(errors,[]);await browser.close();
console.log(`PASS Drawer gallery (${engine}): ${count} viewport/media cases, 112px clipped thumbnails, 44px expand/20px SVG, full attribution, empty/broken fallback, preview navigation, unchanged Detail and Bag data; no console errors.`);
