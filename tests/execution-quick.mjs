import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadPlaywright} from './playwright.mjs';
import {systemLogin,openRow} from './helpers.mjs';
const engine=process.env.BROWSER||'chromium', browser=await loadPlaywright()[engine].launch({headless:true});
const p=await browser.newPage({viewport:{width:1024,height:600}}), errors=[], key='sevago-mes-worker-demo-v3', id='US12-DEMO-01';
p.on('pageerror',e=>errors.push(e.message));
await p.goto(process.env.APP_URL||'http://127.0.0.1:4173');
await systemLogin(p,undefined,undefined,'WC-0137');
await p.locator('[name=employee]').fill('02468');await p.locator('.login-form button[type=submit]').click();await p.locator('#bag-rows').waitFor();
const S=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
async function open(state){
 await p.evaluate(({key,id,state})=>{const s=JSON.parse(localStorage.getItem(key));for(const b of s.bags)if(b.ownerId==='02468')b.state='ready';const b=s.bags.find(b=>b.id===id);Object.assign(b,{state,receivedAt:Date.now()-60000,receivedQty:b.qty,startedAt:Date.now()-30000,runSince:state==='on'?Date.now()-30000:null,runMs:30000,pauseSince:state==='pause'?Date.now()-1000:null});s.currentId=id;s.activeExecutionBagId=['on','pause','setup','pending'].includes(state)?id:null;localStorage.setItem(key,JSON.stringify(s));},{key,id,state});
 await p.reload();await p.locator('#bag-rows').waitFor();await openRow(p,id);await p.locator('.exec-v6').waitFor();
}
for(const state of ['in','ready','setup','on','pause','pending','off','out']){
 await open(state);
 const quick=p.locator('.execution-information [data-action=execution-quick]');
 assert.equal(await quick.count(),['on','pause'].includes(state)?1:0,state);
 if(await quick.count()){
  const r=await quick.boundingBox(),panel=await p.locator('.execution-information').boundingBox(),timer=await p.locator('.state-panel').boundingBox();
  assert.ok(r.height>=48 && r.height<=56);assert.ok(Math.abs(r.width-(panel.width-26))<1);assert.ok(r.y>=timer.y+timer.height);
  assert.equal(await quick.locator('svg').count(),1);assert.equal(await quick.innerText(),'Khai báo đổi trả đá');
  await p.locator('.more-button').click();assert.equal(await p.locator('#dialog [data-id=broken-request]').count(),0);await p.locator('#dialog .dialog-head [data-action=close]').click();
 }
 assert.equal(await p.evaluate(()=>document.documentElement.scrollHeight>innerHeight||document.documentElement.scrollWidth>innerWidth),false,state);
}
await open('on');
// Presentation config never grants permissions, state or master data access.
const matrix=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem(Sevago.Core.KEY)),b=s.bags.find(b=>b.id==='US12-DEMO-01'),w=Sevago.Core.worker(s),op=Sevago.Mock.operations[b.wc];const test=()=>Sevago.BusinessActions.quick(s,b).length;
 const original=[...w.permissions],result={enabled:test()};w.permissions=original.filter(x=>x!=='request');result.noRequest=test();w.permissions=original.filter(x=>x!=='execute');result.noExecute=test();w.permissions=original;b.assignmentRevoked=true;result.revoked=test();delete b.assignmentRevoked;b.valid=false;result.invalid=test();b.valid=true;const mo=b.mo;b.mo='missing';result.noMo=test();b.mo=mo;
 const role=w.role;w.role='leader';const menu=Sevago.Execution.more({state:s,b,btn:(label,action,cls,attrs)=>`<button data-action="${action}" ${attrs}>${label}</button>`,icon:()=>'',esc:x=>String(x)});result.leaderFinding=menu.includes('data-type="finding"')&&!menu.includes('data-type="stone"');w.role=role;
 const config=op.executionQuickActions;op.executionQuickActions=[];result.unconfigured=test();op.executionQuickActions=config;
 // Same renderer resolves a differently keyed operation config, no name check in UI.
 b.operation={executionQuickActions:[{...config[0],id:'configured-alias',label:'Tác vụ cấu hình'}]};result.alias=Sevago.BusinessActions.quick(s,b)[0]?.id;
 return result;});
assert.deepEqual(matrix,{enabled:1,noRequest:0,noExecute:0,revoked:0,invalid:0,noMo:0,leaderFinding:true,unconfigured:0,alias:'configured-alias'});
const before=(await S()).bags.find(b=>b.id===id);
await p.evaluate(()=>Sevago.Services.api.failNext());await p.locator('[data-action=execution-quick]').click();await p.waitForTimeout(500);
assert.equal((await S()).bags.find(b=>b.id===id).state,'on');assert.equal(await p.locator('form[data-form=exchange]').count(),0);
await p.locator('[data-action=execution-quick]').click();await p.locator('form[data-form=exchange]').waitFor();let b=(await S()).bags.find(b=>b.id===id);assert.equal(b.state,'pause');assert.equal(b.startedAt,before.startedAt);assert.equal(b.pauseSession.tasks.length,1);assert.equal(await p.locator('.ex-group').count(),5);
await p.locator('#dialog .dialog-head [data-action=close]').click();b=(await S()).bags.find(b=>b.id===id);assert.equal(b.state,'pause');const since=b.pauseSince;
await p.locator('[data-action=execution-quick]').click();await p.locator('form[data-form=exchange]').waitFor();assert.equal((await S()).bags.find(b=>b.id===id).pauseSince,since);await p.locator('#dialog .dialog-head [data-action=close]').click();
await open('on');fs.mkdirSync('docs/screenshots/execution-quick',{recursive:true});await p.screenshot({path:`docs/screenshots/execution-quick/${engine}-1024x600.png`});
assert.deepEqual(errors,[]);await browser.close();console.log(`PASS ${engine}: 8 Bag states; permission/config/master data gates; no duplicate in More; one tap → saved PAUSE → US12 form; failed PAUSE rollback; cancel/reopen preserves one session; 1024x600 no overflow.`);
