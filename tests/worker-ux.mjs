import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadPlaywright} from './playwright.mjs';
import {auditContrast} from './ux-contrast.mjs';
import {systemLogin,openRow,runAction} from './helpers.mjs';
const engine=process.env.BROWSER||'chromium',phase=process.env.UX_PHASE||'after';
const browser=await loadPlaywright()[engine].launch({headless:true});
const page=await browser.newPage({viewport:{width:1024,height:600}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.type()==='error'&&errors.push(m.text()));
const key='sevago-mes-worker-demo-v3',out=`docs/screenshots/worker-ux/${phase}/${engine}`;fs.mkdirSync(out,{recursive:true});
const report=[];
async function shot(name){await page.waitForTimeout(300);await page.screenshot({path:`${out}/${name}.png`});report.push(await page.evaluate(name=>{
 const visible=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight&&getComputedStyle(e).visibility!=='hidden'};
 const root=document.querySelector('dialog[open]')||document.querySelector('#app');
 const texts=[...root.querySelectorAll('p,small,dt,dd,label,strong,.btn,.badge')].filter(visible);
 const buttons=[...root.querySelectorAll('button,input:not([type=hidden]),select,textarea')].filter(visible);
 return {name,mode:document.documentElement.dataset.workerDisplay||'legacy',smallText:texts.filter(e=>parseFloat(getComputedStyle(e).fontSize)<14).map(e=>({text:e.textContent.trim().slice(0,60),size:getComputedStyle(e).fontSize})),smallTargets:buttons.filter(e=>{const r=e.getBoundingClientRect();return r.width<43.5||r.height<43.5}).map(e=>({text:(e.textContent||e.getAttribute('aria-label')||e.name).trim().slice(0,45),w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})),overflow:document.documentElement.scrollWidth>innerWidth};
 },name));if(phase==='after')report.at(-1).contrast=await page.evaluate(auditContrast);}
if(phase==='before') await page.route('**/*', async route => {
 const url=new URL(route.request().url()), name=url.pathname==='/'?'index.html':url.pathname.split('/').pop(), file=`/tmp/sevago-worker-ux-before/${name}`;
 if(fs.existsSync(file)) await route.fulfill({path:file,contentType:name.endsWith('.css')?'text/css':name.endsWith('.js')?'text/javascript':'text/html'});else await route.continue();
});
await page.goto(process.env.APP_URL||'http://127.0.0.1:4173');await shot('01-auth');await systemLogin(page);await shot('02-worker-login');await page.locator('#employee-code').fill('06312');await page.locator('.login-submit').click();await page.locator('#bag-rows').waitFor();await shot('03-bag-list');
await page.evaluate(k=>{const s=JSON.parse(localStorage.getItem(k));for(const b of s.bags)if(b.ownerId==='06312'&&['on','pause','pending','setup','off'].includes(b.state))b.state='ready';const b=s.bags.find(b=>b.id==='381746438');Object.assign(b,{state:'on',runSince:Date.now()-600000,startedAt:Date.now()-600000,receivedAt:Date.now()-900000,receivedQty:3});s.activeExecutionBagId=b.id;localStorage.setItem(k,JSON.stringify(s));},key);await page.reload();await page.locator('#bag-rows').waitFor();await openRow(page,'381746438');await shot('04-execution-on');
for(const [a,name]of [['info','05-info'],['guide','06-guide'],['pause','07-pause'],['finish','08-off-reason'],['scan','09-scan']]){await page.locator(`[data-action=${a}]`).first().click();await shot(name);await page.locator('#dialog .dialog-head [data-action=close]').click();}
await page.locator('[data-action=back]').first().click();if(await page.locator('[data-action=clear-search]').isVisible())await page.locator('[data-action=clear-search]').click();await page.locator('[data-action=select-mode]').click();await page.locator('tr[data-id="381746438"] .select-box').click();await shot('10-batch-selection');await page.locator('[data-action=select-mode]').click();await page.locator('[data-action=requests]').first().click();await shot('11-requests');await page.locator('[data-action=notifications]').first().click();await shot('12-notifications');await page.locator('#dialog .dialog-head [data-action=close]').click();
if(phase==='after'){
 const immutable=await page.evaluate(k=>JSON.stringify(JSON.parse(localStorage.getItem(k)).bags),key);
 await page.locator('[data-action=sys-menu]').click();await page.locator('[data-action=display-settings]').click();await page.locator('[data-action=display-mode][data-mode=large]').click();
 assert.equal(await page.locator('html').getAttribute('data-worker-display'),'large');await page.locator('#dialog .dialog-head [data-action=close]').click();await page.locator('[data-action=back]').first().click();await shot('13-large-list');await openRow(page,'381746438');await shot('14-large-execution');
 assert.equal(await page.evaluate(k=>JSON.stringify(JSON.parse(localStorage.getItem(k)).bags),key),immutable,'UI preference never mutates Bag data');
 for(const [width,height] of [[1024,600],[1280,720],[1366,768],[1920,1080]]){await page.setViewportSize({width,height});for(const mode of ['standard','large']){await page.evaluate(mode=>Sevago.Display.setMode(mode),mode);const r=await page.locator('.execution-action-bar').boundingBox();assert.ok(r.y+r.height<=height&&r.y>=0,'action bar visible');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}}
 await page.setViewportSize({width:1024,height:600});await page.evaluate(()=>Sevago.Display.setMode('large'));await page.reload();await page.locator('#bag-rows').waitFor();assert.equal(await page.locator('html').getAttribute('data-worker-display'),'large');
 await page.locator('.worker-switch').click();await page.locator('#employee-code').fill('05679');await page.locator('.login-submit').click();await page.locator('#bag-rows').waitFor();assert.equal(await page.locator('html').getAttribute('data-worker-display'),'standard','per-worker preference isolated');
}
assert.deepEqual(errors,[]);assert.ok(report.every(r=>!r.overflow));if(phase==='after')assert.ok(report.every(r=>!r.smallText.length&&!r.smallTargets.length&&!r.contrast.length),JSON.stringify(report.filter(r=>r.smallText.length||r.smallTargets.length)));fs.writeFileSync(`${out}/audit.json`,JSON.stringify(report,null,2));await browser.close();console.log(`PASS Worker UX ${phase} ${engine}: ${report.length} screen captures, ${report.reduce((n,r)=>n+r.smallText.length,0)} sub-14 text samples, ${report.reduce((n,r)=>n+r.smallTargets.length,0)} small targets`);
