import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadPlaywright} from './playwright.mjs';
import {systemLogin,openRow,runAction} from './helpers.mjs';
const engine=process.env.BROWSER||'chromium',browser=await loadPlaywright()[engine].launch({headless:true});
const p=await browser.newPage({viewport:{width:1024,height:600},hasTouch:true}), errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.goto(process.env.APP_URL||'http://127.0.0.1:4173/?demo=full');
await systemLogin(p,'stone.demo','123456',null);await p.locator('[name=employee]').fill('02468');await p.locator('.login-form [type=submit]').click();await p.locator('#bag-rows').waitFor();await openRow(p,'SO-261100037');
const D=p.locator('#dialog'), guard=p.locator('.dismiss-confirm');
const snapshot=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem(Sevago.Core.KEY));return JSON.stringify({bags:s.bags,auth:s.authSession,worker:s.workerSession});});
const before=await snapshot();
for(const a of ['info','guide','notifications','more']){
 await runAction(p,a);await D.waitFor();await p.waitForTimeout(220);
 await D.locator('.dialog-head').click();assert.equal(await D.evaluate(e=>e.open),true);
 await p.mouse.click(2,2);assert.equal(await D.evaluate(e=>e.open),false,a+' outside');
 await runAction(p,a);await p.keyboard.press('Escape');assert.equal(await D.evaluate(e=>e.open),false,a+' ESC');
}
assert.equal(await snapshot(),before,'read-only dismissal keeps Bag, Timer anchors and sessions');
await runAction(p,'scan');await p.locator('#scanner-workspace').waitFor();await p.locator('.scanner-demo-heading').click();assert.equal(await D.evaluate(e=>e.open),true);
await p.touchscreen.tap(2,2);assert.equal(await D.evaluate(e=>e.open),false);assert.equal(await p.locator('#scanner-workspace').count(),0);
await runAction(p,'reset-confirm');await p.mouse.click(2,2);assert.equal(await D.evaluate(e=>e.open),true,'important confirmation ignores outside');await D.locator('[data-action=close]').first().click();
// Real Stone declaration: clean ESC; changed custom state survives canceling close.
await p.locator('[data-action=execution-quick]').click();await D.locator('[data-form=exchange]').waitFor();await p.keyboard.press('Escape');assert.equal(await D.evaluate(e=>e.open),false);assert.equal(await guard.count(),0);
await p.locator('[data-action=execution-quick]').click();await D.locator('[data-action=ex-toggle]').first().click();await D.locator('[data-action=ex-add]').first().click();await D.locator('[data-action=ex-choose][data-code="SAPP-2MM"]').click();
await D.locator('.dialog-head [data-action=close]').click();await guard.waitFor();fs.mkdirSync('docs/screenshots/modal-dismiss',{recursive:true});await p.screenshot({path:`docs/screenshots/modal-dismiss/${engine}-dirty-confirm.png`});assert.equal(await D.locator('.ex-line').count(),1);await guard.locator('[data-dismiss=stay]').click();assert.equal(await D.locator('.ex-line').count(),1);
await p.keyboard.press('Escape');await guard.waitFor();await p.keyboard.press('Escape');assert.equal(await guard.count(),0);assert.equal(await D.evaluate(e=>e.open),true);
await D.locator('.dialog-head [data-action=close]').click();await guard.locator('[data-dismiss=close]').click();assert.equal(await D.evaluate(e=>e.open),false);
// Isolated shared component: outside gestures, dirty native controls, busy lock,
// click-through protection. This also validates both options independent of forms.
await p.evaluate(()=>{document.body.innerHTML='<button id="behind" style="position:fixed;inset:0">Behind</button><dialog id="test-modal" style="width:300px;height:200px"><form><input name="note" value="initial"></form><button id="x">X</button></dialog>';window.hits=0;document.querySelector('#behind').onclick=()=>hits++;window.blocked=false;const d=document.querySelector('#test-modal');window.ctrl=Sevago.ModalDismiss.attach(d,{close:()=>d.close(),isBusy:()=>blocked});window.reopen=(options={})=>{d.showModal();ctrl.begin(options);};document.querySelector('#x').onclick=()=>ctrl.request();reopen();});
const T=p.locator('#test-modal');await p.mouse.click(2,2);assert.equal(await T.evaluate(e=>e.open),false);assert.equal(await p.evaluate(()=>hits),0);
await p.evaluate(()=>reopen());await T.locator('input').fill('changed');await p.touchscreen.tap(2,2);await guard.waitFor();await guard.locator('[data-dismiss=stay]').click();assert.equal(await T.locator('input').inputValue(),'changed');await T.locator('input').fill('initial');await p.mouse.click(2,2);assert.equal(await T.evaluate(e=>e.open),false,'restored values clean');
await p.evaluate(()=>{reopen();blocked=true;});for(const method of ['outside','escape','button']){if(method==='outside')await p.mouse.click(2,2);if(method==='escape')await p.keyboard.press('Escape');if(method==='button')await T.locator('#x').click();assert.equal(await T.evaluate(e=>e.open),true,'busy '+method);}
await p.evaluate(()=>blocked=false);let r=await T.boundingBox();await p.mouse.move(r.x+30,r.y+100);await p.mouse.down();await p.mouse.move(2,2);await p.mouse.up();assert.equal(await T.evaluate(e=>e.open),true,'content drag outside stays open');await p.mouse.click(2,2);assert.equal(await T.evaluate(e=>e.open),false);
assert.deepEqual(errors,[]);await browser.close();console.log(`PASS ${engine}: shared modal/drawer mouse+touch backdrop, content/drag safe, ESC/X, dirty confirmation/cancel/restore, critical opt-out, transaction lock, Scanner workspace, no click-through, contexts preserved.`);
