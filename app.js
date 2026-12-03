/* Local, interactive prototype. No production API, scanner or scale is connected. */
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const app = $('#app');
  const dialog = $('#dialog');
  const STORAGE_KEY = 'sevago-mes-worker-demo-v1';
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icons = {
    scan:'<path d="M4 7V4h3m10 0h3v3M4 17v3h3m10 0h3v-3M7 12h10"/>',
    maximize:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    minimize:'<path d="M3 8h5V3m8 0v5h5M8 21v-5H3m13 5v-5h5"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-11 12a2 2 0 0 0 4 0"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    gem:'<path d="M6 3h12l4 6-10 13L2 9l4-6Zm-4 6h20M6 3l6 19 6-19M6 9l6-6 6 6"/>',
    layers:'<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    clipboard:'<rect x="5" y="4" width="14" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 11h6M9 16h6"/>',
    scale:'<path d="M12 3v17M5 20h14M3 7h18M5 7 2 14h6L5 7Zm14 0-3 7h6l-3-7Z"/>',
    return:'<path d="M3 10a9 9 0 0 1 15-6l3 3m0-5v5h-5M21 14a9 9 0 0 1-15 6l-3-3m0 5v-5h5"/>',
    package:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 5v10l9 5 5-3M12 13v10M7 5l9 5m4 3v8m-4-4h8"/>',
    alert:'<path d="m10.3 3.8-9 15.4A1.8 1.8 0 0 0 2.9 22h18.2a1.8 1.8 0 0 0 1.6-2.8l-9-15.4a2 2 0 0 0-3.4 0ZM12 9v5m0 4h.01"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',
    arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    play:'<path d="m8 4 12 8-12 8V4Z"/>',
    pause:'<path d="M8 4v16M16 4v16"/>',
    wifi:'<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-4 4h.01"/>',
    settings:'<path d="M4 7h16M4 17h16"/><circle cx="8" cy="7" r="3" fill="white"/><circle cx="16" cy="17" r="3" fill="white"/>',
    book:'<path d="M12 5v16M3 3h5a4 4 0 0 1 4 2 4 4 0 0 1 4-2h5v16h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3V3Z"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.clipboard}</svg>`;
  const btn = (text, action, cls = '', attrs = '') => `<button type="button" class="btn ${cls}" data-action="${action}" ${attrs}>${text}</button>`;
  const time = (value) => value ? new Date(value).toLocaleTimeString('vi-VN', {hour:'2-digit',minute:'2-digit'}) : '—';
  const grams = (v) => Number(v || 0).toFixed(3);
  const elapsed = (ms) => { const seconds = Math.max(0,Math.floor(ms/1000)); return `${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`; };
  const labels = {in:'Chờ nhận · IN', ready:'Đã nhận · Chờ làm', on:'Đang gia công · ON', pause:'Tạm dừng · PAUSE', pending:'Chờ xử lý · PENDING', off:'Chờ bàn giao · OFF', out:'Đã bàn giao · OUT'};
  const stamp = (hours, minutes) => { const d = new Date(); d.setHours(hours,minutes,0,0); return d.getTime(); };
  const event = (b, text, at = Date.now()) => b.events.push({at,text});
  function seed() {
    const quantities = [8,10,6,12,6,3,4,2];
    const ids = ['381746431','381746432','381746433','381746434','381746435','381746438','381746439','381746440'];
    const finish = [[8,25],[8,58],[9,30],[10,8],[10,45]];
    const bags = ids.map((id,i) => {
      const done = i < 5;
      const outAt = done ? stamp(...finish[i]) : null;
      const receivedAt = done ? outAt-24*60000 : i === 6 ? stamp(10,40) : null;
      return { id, item:i===7?'R_482016-Y-W-18':'R_481983-Y-W-16', mo:'MO-2400321', wc:'B4', qty:quantities[i], receivedQty:receivedAt?quantities[i]:null, input:12.5, previousWeight:12.5, state:done?'out':i===6?'ready':'in', good:done?quantities[i]:null, ng:done?0:null, receivedAt, startedAt:done?outAt-22*60000:null, offAt:done?outAt-2*60000:null, outAt, runMs:done?20*60000:0, runSince:null, pauseSince:null, pauseMs:0, reason:'', weighing:done?{output:12.35,recovery:.12,added:0,loss:.03,at:outAt-60000}:null, events:done?[{at:receivedAt,text:'Đã nhận Bag · IN'},{at:outAt-22*60000,text:'Bắt đầu gia công · ON'},{at:outAt-2*60000,text:'Kết thúc gia công · OFF'},{at:outAt,text:'Đã bàn giao đến B5 · OUT'}]:receivedAt?[{at:receivedAt,text:'Đã nhận Bag · IN'}]:[{at:stamp(10,40),text:'Bag được giao vào hàng chờ'}] };
    });
    return {version:1, currentId:'381746438', bags, requests:[], online:true, nextRequest:1, notifications:[], savedAt:null};
  }
  let storage = true;
  let state;
  try { localStorage.setItem(STORAGE_KEY+'-probe','1'); localStorage.removeItem(STORAGE_KEY+'-probe'); const raw = JSON.parse(localStorage.getItem(STORAGE_KEY)||'null'); state=raw?.version===1&&Array.isArray(raw.bags)&&raw.bags.some(b=>b.id===raw.currentId)?raw:seed(); } catch { storage=false; state=seed(); }
  let view='today', filter='all', query='', modalBagId=null, toastTimer, scaleTimer;
  let scale={tared:false,stable:false,value:null};
  const bag = (id=state.currentId) => state.bags.find(b=>b.id===id);
  const remaining = () => state.bags.filter(b=>b.state!=='out');
  const currentNext = () => state.bags.find(b=>b.state!=='out'&&b.id!==state.currentId);
  const activeRequests = () => state.requests.filter(r=>r.status!=='done');
  const runTime = b => (b.runMs||0)+(b.state==='on'&&b.runSince?Date.now()-b.runSince:0);
  const pauseTime = b => (b.pauseMs||0)+(b.pauseSince?Date.now()-b.pauseSince:0);
  const stats = () => ({out:state.bags.filter(b=>b.state==='out'), off:state.bags.filter(b=>b.state==='off'), waiting:state.bags.filter(b=>['in','ready'].includes(b.state)), active:state.bags.filter(b=>['on','pause','pending'].includes(b.state))});
  const badge = b => `<span class="badge ${b.state==='out'?'success':['pause','pending','off'].includes(b.state)?'warning':['ready','on'].includes(b.state)?'accent':''}">${esc(labels[b.state])}</span>`;
  function toast(text) { $('#toast').textContent=text; $('#toast').classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4200); }
  function commit(change, message, allowOffline=false) {
    if(!state.online&&!allowOffline) { formError('Mất kết nối mô phỏng. Chưa ghi nhận thao tác; bật lại kết nối trong Chế độ thử.'); toast('Chưa ghi nhận. Hãy bật lại kết nối trong Chế độ thử.'); return false; }
    const before=JSON.stringify(state);
    try { change(); state.savedAt=Date.now(); if(storage)localStorage.setItem(STORAGE_KEY,JSON.stringify(state)); }
    catch { state=JSON.parse(before); formError('Không lưu được dữ liệu. Dữ liệu trước đó được giữ nguyên.'); toast('Không lưu được dữ liệu trên trình duyệt.'); return false; }
    closeDialog(); render(); if(message)toast(message); return true;
  }
  function stopRunning(b) { if(b.runSince){b.runMs+=(Date.now()-b.runSince);b.runSince=null;} }
  function stopPause(b) { if(b.pauseSince){b.pauseMs+=(Date.now()-b.pauseSince);b.pauseSince=null;} }
  function tabs() { return `<div class="tabs" role="tablist" aria-label="Không gian làm việc"><button role="tab" aria-selected="${view==='work'}" data-action="view-work">Đang làm</button><button role="tab" aria-selected="${view==='today'}" data-action="view-today">Hôm nay</button></div>`; }
  function fullViewButton() {
    if(window.__MES_BROWSER_URL__)return `<a class="btn fullview" href="${esc(window.__MES_BROWSER_URL__)}" target="_blank" rel="noopener noreferrer" aria-label="Mở full view trong trình duyệt" title="Mở full view trong trình duyệt">${icon('maximize')}<span class="fullview-label">Full view</span></a>`;
    const active=Boolean(document.fullscreenElement);
    return btn(icon(active?'minimize':'maximize')+`<span class="fullview-label">${active?'Thu nhỏ':'Full view'}</span>`,'fullscreen','fullview',`aria-label="${active?'Thoát toàn màn hình':'Mở full view'}" title="${active?'Thoát toàn màn hình · Esc':'Mở full view'}" aria-pressed="${active}"`);
  }
  async function toggleFullscreen() {
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.fullscreenEnabled&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
      else toast('Trình duyệt chưa cho phép toàn màn hình ở đây. Mở app trong cửa sổ trình duyệt riêng để xem full view.');
    } catch { toast('Không mở được toàn màn hình. Bạn có thể dùng chức năng toàn màn hình của trình duyệt.'); }
  }
  function header() { return `<header class="topbar"><div class="top-left"><div class="brand">SEVAGO<small>Thực thi sản xuất</small></div><div class="location"><strong>XSX · Line 01 · B4</strong><small>Seat 08 · M-1233</small></div></div><form class="scan" id="scan-form" role="search">${icon('scan')}<input name="code" aria-label="Quét hoặc nhập mã Bag" placeholder="Quét mã Bag" autocomplete="off" inputmode="numeric"></form><div class="worker">${fullViewButton()}${btn(icon('bell'),'notifications','icon','aria-label="Thông báo"')}<button class="profile" data-action="profile" aria-label="Tài khoản Thiên Bụt"><span><strong>Thiên Bụt</strong><small>06312 · Công nhân</small></span>${icon('user')}</button></div></header>`; }
  function toolbar() {
    const title=view==='today'?'Công việc hôm nay':bag().state==='out'?'Bag đã bàn giao':'Xử lý Bag';
    const date=new Date().toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'});
    return `<div class="toolbar toolbar-compact"><div class="page-copy"><h1>${title}</h1><p>${date} · Ca hiện tại</p></div><div class="toolbar-controls">${tabs()}${view==='work'?btn(icon('layers')+'<span class="label-optional"><span class="label-full">Hàng </span>chờ</span> · '+remaining().length,'queue'):''}${btn(icon('clipboard')+'<span class="label-optional">Yêu cầu</span> · '+activeRequests().length,'requests')}</div></div>`;
  }
  function steps(b) {
    const current={in:0,ready:1,on:1,pause:1,pending:b.receivedAt?1:0,off:2,out:3}[b.state];
    const paused=['pause','pending'].includes(b.state);
    const moving=!paused&&b.state!=='out';
    return `<ol class="workflow ${paused?'is-paused':''}" data-moving="${moving}" aria-label="Tiến trình Bag · ${esc(labels[b.state])}">${['Nhận Bag','Gia công','Kết thúc','Bàn giao'].map((label,i)=>{
      const done=i<current||b.state==='out';
      const active=i===current&&b.state!=='out';
      return `<li class="flow-step ${done?'is-done':active?'is-current':''}" ${active?'aria-current="step"':''}><span class="flow-node" aria-hidden="true">${done?icon('check'):i+1}</span><span class="flow-label">${label}</span>${i<3?'<span class="flow-link" aria-hidden="true"><i></i></span>':''}</li>`;
    }).join('')}</ol>`;
  }
  function phaseNote(b) {
    const notes={in:'Kiểm tra mã Bag, số lượng và trọng lượng trước khi nhận.',ready:'Xem hướng dẫn kỹ thuật, chuẩn bị nguyên liệu rồi bắt đầu gia công.',on:'Đang ghi nhận thời gian gia công. Tạm dừng khi bạn ngừng làm Bag này.',pause:`Đang tạm dừng: ${esc(b.reason)}. Tiếp tục khi bạn sẵn sàng.`,pending:`Đang chờ xử lý: ${esc(b.reason)}. Xem yêu cầu để theo dõi phản hồi.`,off:b.weighing?'Đã lưu kết quả cân. Kiểm tra lại thông tin và xác nhận bàn giao.':'Đã kết thúc gia công. Cân, đối soát trước khi bàn giao tại WC minh họa này.',out:`Đã bàn giao lúc ${time(b.outAt)} · ${b.good} chiếc đạt, ${b.ng} chiếc lỗi. ${currentNext()?'Mở Bag tiếp theo để tiếp tục.':'Bạn đã hoàn tất hàng chờ hiện tại.'}`};
    return `<p class="context-note ${['pause','pending'].includes(b.state)?'warning':b.state==='out'?'success':['ready','on'].includes(b.state)?'accent':''}">${notes[b.state]}</p>`;
  }
  function clock(b) {
    if(b.state==='on')return `<small class="clock-caption">Thời gian gia công</small><strong class="timer" data-timer="run">${elapsed(runTime(b))}</strong>`;
    if(['pause','pending'].includes(b.state))return `<small class="clock-caption">Thời gian chờ / tạm dừng</small><strong class="timer" data-timer="pause">${elapsed(pauseTime(b))}</strong>`;
    return `<small class="clock-caption">${b.state==='out'?'Đã bàn giao '+time(b.outAt):b.state==='off'?'Thời gian gia công '+elapsed(runTime(b)):b.state==='ready'?'Đã nhận lúc '+time(b.receivedAt):'Chưa ghi nhận IN'}</small>`;
  }
  function primaryActions(b) {
    const map={in:[['Báo sai lệch','reject'],['Xác nhận nhận Bag','receive']],ready:[['Hướng dẫn thao tác','guide'],[icon('play')+'Bắt đầu gia công','start']],on:[['Tạm dừng','pause'],['Kết thúc gia công','finish']],pause:[['Xem lý do / lịch sử','info'],['Tiếp tục gia công','resume']],pending:[['Thông tin Bag','info'],['Xem yêu cầu đang chờ','pending-request']],off:[['Kiểm tra sản lượng','result'],[b.weighing?'Bàn giao Bag':'Cân và đối soát',b.weighing?'handoff':'weigh']],out:[['Xem công việc hôm nay','view-today'],[currentNext()?'Mở Bag tiếp theo '+icon('arrow'):'Xem lịch sử Bag',currentNext()?'next':'info']]};
    return `<div class="actions">${map[b.state].map(([text,action],i)=>btn(text,action,i?'primary':'')).join('')}</div>`;
  }
  function workView() { const b=bag(),s=stats(),qty=s.out.reduce((n,x)=>n+x.good,0); return `<main class="work">${toolbar()}<div class="dayline work-context"><button class="day-result" data-action="view-today">Hôm nay: <strong>${s.out.length} Bag</strong> đã bàn giao · <strong>${qty} chiếc</strong> ${icon('chevron')}</button>${steps(b)}</div><section class="bag-card" data-state="${b.state}" aria-label="Bag hiện tại"><div class="bag-inner"><div class="bag-head"><div class="product"><div class="picture" role="img" aria-label="Chưa có ảnh sản phẩm">${icon('gem')}</div><div><h2>Bag ${b.id}</h2><p>${b.item}</p><small>${b.mo} · Công đoạn ${b.wc}</small></div></div><div class="bag-clock">${badge(b)}${clock(b)}</div></div><dl class="metadata"><div><dt>${b.state==='in'?'Số lượng bàn giao':'Số lượng nhận'}</dt><dd>${b.receivedQty??b.qty} <small>chiếc</small></dd></div><div><dt>${b.receivedAt?'Trọng lượng IN':'Trọng lượng OUT trước'}</dt><dd>${grams(b.input)} <small>g</small></dd></div><div><dt>Máy gia công</dt><dd>M-1233</dd></div>${btn('Thông tin & lịch sử '+icon('chevron'),'info')}</dl>${phaseNote(b)}${b.state!=='out'?`<div class="quick">${btn(icon('scale')+(b.state==='off'?'Cân đầu ra':'Cân Bag'),'weigh')}${btn(icon('return')+'Đổi trả','return')}${btn(icon('package')+'Cấp NVL','material')}${btn(icon('alert')+'Sự cố','issue')}</div>`:''}</div></section>${primaryActions(b)}</main>`; }
  function filterBags() {
    let rows=state.bags.filter(b=>filter==='all'||filter==='out'&&b.state==='out'||filter==='off'&&b.state==='off'||filter==='waiting'&&['in','ready'].includes(b.state)||filter==='active'&&['on','pause','pending'].includes(b.state));
    rows=rows.filter(b=>(b.id+' '+b.item).toLowerCase().includes(query.toLowerCase()));
    return rows.sort((a,b)=>a.id===state.currentId?-1:b.id===state.currentId?1:a.state==='out'&&b.state!=='out'?1:b.state==='out'&&a.state!=='out'?-1:a.state==='out'?(b.outAt-a.outAt):0);
  }
  function rowsHtml() { const rows=filterBags();return rows.length?rows.map(b=>`<tr class="${b.id===state.currentId?'current':''}"><td><button class="bag-link" data-action="${b.id===state.currentId&&b.state!=='out'?'open-current':'history-bag'}" data-id="${b.id}">${b.id}${b.id===state.currentId&&b.state!=='out'?icon('arrow'):''}<small>${b.wc} · ${b.item}</small></button></td><td data-label="Số lượng">${b.receivedQty??b.qty} chiếc${b.ng?`<span class="row-sub">${b.ng} chiếc lỗi</span>`:''}</td><td data-label="Trạng thái">${badge(b)}</td><td data-label="Thời gian làm">${b.startedAt?elapsed(runTime(b)):'—'}<span class="row-sub">${b.startedAt?'ON '+time(b.startedAt):b.receivedAt?'IN '+time(b.receivedAt):'Chưa nhận'}</span></td><td data-label="Bàn giao">${time(b.outAt)}<span class="row-sub">${b.outAt?b.good+' chiếc đạt':'Chưa OUT'}</span></td></tr>`).join(''):'<tr><td colspan="5" class="table-empty">Không có Bag phù hợp. Thử đổi bộ lọc hoặc mã tìm kiếm.</td></tr>'; }
  function todayView() {
    const s=stats(),qty=s.out.reduce((n,b)=>n+b.good,0);
    const filters=[['all','Tất cả',state.bags.length],['waiting','Chờ làm',s.waiting.length],['active','Đang xử lý',s.active.length],['off','Chờ bàn giao',s.off.length],['out','Đã bàn giao',s.out.length]];
    return `<main class="today">${toolbar()}<div class="filters" role="group" aria-label="Lọc trạng thái Bag">${filters.map(([key,label,n])=>`<button aria-pressed="${filter===key}" data-action="filter" data-filter="${key}">${label} · ${n}</button>`).join('')}<label class="table-search">${icon('search')}<input id="bag-search" aria-label="Tìm mã Bag hoặc sản phẩm" placeholder="Tìm mã Bag…" value="${esc(query)}"></label></div><div class="table-wrap"><table><thead><tr><th>Bag / Công đoạn</th><th>Số lượng</th><th>Trạng thái</th><th>Thời gian làm</th><th>Bàn giao</th></tr></thead><tbody id="bag-rows">${rowsHtml()}</tbody></table></div><div class="today-foot"><span class="today-total"><strong>${s.out.length} Bag</strong> đã bàn giao · <strong>${qty} chiếc đạt</strong></span><span>Mở Bag hiện tại để xử lý · Các Bag khác chỉ xem lịch sử.</span></div></main>`;
  }
  function render() {
    const focused=document.activeElement?.closest('[data-action]');
    const focusKey=focused?{action:focused.dataset.action,id:focused.dataset.id,filter:focused.dataset.filter}:null;
    app.innerHTML=header()+(!state.online?'<div class="offline" role="alert">Đang giả lập mất kết nối · Các thao tác mới chưa được ghi nhận.</div>':'')+`<div class="content">${view==='today'?todayView():workView()}</div><footer class="footer"><span class="storage-note">${icon(state.online?'wifi':'alert')}Bản thử · ${storage?'Lưu trên trình duyệt':'Chỉ lưu trong phiên này'}</span><span class="footer-location">XSX · B4 · Seat 08 · Cân mô phỏng</span><button data-action="demo">Chế độ thử</button></footer>`;
    if(focusKey){const target=[...app.querySelectorAll('[data-action]')].find(el=>el.dataset.action===focusKey.action&&el.dataset.id===focusKey.id&&el.dataset.filter===focusKey.filter)||app.querySelector('.actions .primary')||app.querySelector('[role=tab][aria-selected=true]');target?.focus({preventScroll:true});}
  }
  function closeDialog() { clearTimeout(scaleTimer); if(dialog.open)dialog.close(); dialog.innerHTML=''; modalBagId=null; }
  function showDialog(title,body,footer='',form='',wide=false,contextId=state.currentId) {
    closeDialog(); modalBagId=contextId; dialog.className=wide?'wide':'';
    dialog.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${title}</h2>${btn(icon('close'),'close','icon','aria-label="Đóng hộp thoại"')}</div>${form?`<form class="dialog-form" data-form="${form}" novalidate>`:''}<div class="dialog-body">${body}${form?'<p class="form-error" role="alert"></p>':''}</div>${footer?`<div class="dialog-foot">${footer}</div>`:''}${form?'</form>':''}`;
    dialog.showModal();
  }
  const context = b => `<div class="dialog-context"><strong>Bag ${b.id}</strong> · ${b.wc} · ${b.item}</div>`;
  const cancel = () => btn('Huỷ','close');
  const submit = (label) => `<button type="submit" class="btn primary">${label}</button>`;
  const field = (label,name,value='',type='text',attrs='',help='') => `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}>${help?`<small>${help}</small>`:''}</div>`;
  const noteField = (label='Ghi chú',required=false) => `<div class="field full"><label for="f-note">${label}${required?' <span class="required">*</span>':''}</label><textarea id="f-note" name="note" maxlength="500" placeholder="Nhập nội dung…" ${required?'required':''}></textarea></div>`;
  function formError(message) { const el=dialog.querySelector('.form-error');if(el)el.textContent=message; }
  function showInfo(id=state.currentId) { const b=bag(id);if(!b)return;showDialog('Thông tin & lịch sử',context(b)+`<dl class="detail-list"><div><dt>Trạng thái</dt><dd>${badge(b)}</dd></div><div><dt>Lệnh sản xuất</dt><dd>${b.mo}</dd></div><div><dt>Số lượng nhận</dt><dd>${b.receivedQty??'Chưa IN'}${b.receivedQty!==null?' chiếc':''}</dd></div><div><dt>Trọng lượng IN</dt><dd>${b.receivedAt?grams(b.input)+' g':'Chưa IN'}</dd></div><div><dt>Thời gian gia công</dt><dd>${elapsed(runTime(b))}</dd></div><div><dt>Sản lượng tốt / lỗi</dt><dd>${b.good!==null?b.good+' / '+b.ng+' chiếc':'Chưa khai báo'}</dd></div>${b.weighing?`<div><dt>Trọng lượng OUT</dt><dd>${grams(b.weighing.output)} g</dd></div><div><dt>Thu hồi / hao hụt tham khảo</dt><dd>${grams(b.weighing.recovery)} / ${grams(b.weighing.loss)} g</dd></div>`:''}</dl><h3>Lịch sử thao tác</h3><ol class="timeline">${[...b.events].reverse().map(e=>`<li><time>${time(e.at)}</time><p>${esc(e.text)}</p></li>`).join('')}</ol>`,btn('Đóng','close')+(b.id===state.currentId&&view==='today'?btn('Mở Bag hiện tại','back-current','primary'):''),'',false,id); }
  function showQueue() {const rows=state.bags.filter(b=>b.state!=='out'||b.id===state.currentId);showDialog('Hàng chờ được giao',`<p class="sub">Xử lý tuần tự từng Bag. Danh sách này dùng để xem thứ tự.</p><ol class="queue-list">${rows.map((b,i)=>`<li class="queue-row ${b.id===state.currentId?'current':''}"><span class="position">${i+1}</span><div><strong>Bag ${b.id}</strong><small>${b.qty} chiếc · ${b.wc}${b.id===state.currentId?' · Bag hiện tại':''}</small></div>${badge(b)}</li>`).join('')}</ol>`,btn('Đóng','close')); }
  function showReceive() {const b=bag();if(b.state!=='in')return;showDialog('Kiểm tra và nhận Bag',context(b)+`<p class="sub">Đối chiếu với Bag thực tế. Dữ liệu trọng lượng được lấy từ OUT công đoạn trước.</p><div class="fields">${field('Số lượng kiểm đếm *','qty',b.qty,'number','min="1" step="1" required')}${field('Trọng lượng IN (g) *','weight',grams(b.previousWeight),'number','min="0.001" step="0.001" required')}<div class="field full"><small>Dữ liệu mẫu bàn giao: ${b.qty} chiếc · ${grams(b.previousWeight)} g. Nếu sai lệch, gửi yêu cầu kiểm tra trước khi nhận.</small></div></div>`,btn('Báo sai lệch','reject')+submit('Xác nhận IN'),'receive'); }
  function showStart() {const b=bag();if(b.state!=='ready')return;showDialog('Bắt đầu gia công',context(b)+`<dl class="detail-list"><div><dt>Công đoạn</dt><dd>B4</dd></div><div><dt>Máy</dt><dd>M-1233 · Seat 08</dd></div><div><dt>Số lượng</dt><dd>${b.receivedQty} chiếc</dd></div><div><dt>Trọng lượng IN</dt><dd>${grams(b.input)} g</dd></div></dl><p class="context-note">Thời gian gia công bắt đầu khi bạn xác nhận ON.</p>`,cancel()+submit('Xác nhận bắt đầu'),'start'); }
  function showPause() {if(bag().state!=='on')return;showDialog('Tạm dừng gia công',context(bag())+`<div><p class="choice-heading">Lý do tạm dừng <span class="required">*</span></p><input type="hidden" name="reason"><div class="choices">${['Nghỉ cá nhân','Đổi dụng cụ','Chờ vật tư','Sự cố máy'].map(x=>btn(esc(x),'choice','','data-value="'+esc(x)+'" aria-pressed="false"')).join('')}</div></div>${noteField()}`,cancel()+submit('Xác nhận tạm dừng'),'pause'); }
  function showFinish() {const b=bag();if(b.state!=='on')return;showDialog('Kết thúc gia công',context(b)+`<p class="sub">Đã nhận ${b.receivedQty} chiếc. Kiểm đếm và khai báo kết quả trước khi OFF.</p><div class="fields">${field('Số lượng đạt *','good','','number','min="0" step="1" required')}${field('Số lượng lỗi *','ng','0','number','min="0" step="1" required')}${noteField('Ghi chú sản phẩm lỗi / công việc')}</div><p class="context-note">OFF kết thúc thời gian gia công. Cân và bàn giao OUT là bước tiếp theo.</p>`,cancel()+submit('Xác nhận kết thúc'),'finish'); }
  function showResult() {const b=bag();showDialog('Kết quả gia công',context(b)+`<dl class="detail-list"><div><dt>Số lượng đạt</dt><dd>${b.good} chiếc</dd></div><div><dt>Số lượng lỗi</dt><dd>${b.ng} chiếc</dd></div><div><dt>Thời gian gia công</dt><dd>${elapsed(runTime(b))}</dd></div><div><dt>Kết thúc lúc</dt><dd>${time(b.offAt)}</dd></div></dl><p class="sub">Bản thử giữ kết quả đã xác nhận. Việc điều chỉnh cần theo quyền và quy trình thực tế.</p>`,btn('Đóng','close')); }
  function showWeigh() {const b=bag();if(b.state!=='off'){showDialog('Thông tin cân Bag',context(b)+`<dl class="detail-list"><div><dt>Trọng lượng OUT trước</dt><dd>${grams(b.previousWeight)} g</dd></div><div><dt>Trọng lượng IN</dt><dd>${b.receivedAt?grams(b.input)+' g':'Chưa xác nhận IN'}</dd></div></dl><p class="context-note">Luồng WC mẫu: xác nhận trọng lượng khi IN, cân đầu ra sau khi OFF. Chức năng đọc cân bên dưới là mô phỏng.</p>`,btn('Đóng','close'));return;}
    scale={tared:false,stable:false,value:null};showDialog('Cân và đối soát đầu ra',context(b)+`<div class="scale-layout"><div class="scale-device"><span class="badge">${icon('scale')}Cân mô phỏng</span><strong class="scale-weight" id="scale-weight">— <small>g</small></strong><span class="sub" id="scale-status">1. Tare trước khi đọc cân</span><div class="scale-controls">${btn('Tare / Về 0','tare')}${btn('Đọc cân','read-scale','','disabled')}</div></div><div><div class="fields">${field('Giá trị cân mô phỏng (g)','simWeight',b.weighing?grams(b.weighing.output):'12.350','number','min="0" step="0.001" required')}${field('Thu hồi (g)','recovery',b.weighing?grams(b.weighing.recovery):'0.120','number','min="0" step="0.001" required')}${field('Vật tư bổ sung (g)','added',b.weighing?grams(b.weighing.added):'0.000','number','min="0" step="0.001" required')}</div><div class="balance"><span>Trọng lượng IN</span><strong>${grams(b.input)} g</strong></div><div class="balance"><span>Hao hụt tham khảo</span><strong id="loss-value">—</strong></div></div></div><p class="sub">IN + vật tư bổ sung − đầu ra − thu hồi. Chưa áp dụng định mức từng WC trong bản thử.</p>`,cancel()+`<button type="submit" class="btn primary" id="save-weigh" disabled>Lưu kết quả cân</button>`,'weigh',true);
  }
  function updateScale() {if(!dialog.open||!dialog.querySelector('#loss-value'))return;const recovery=Number(dialog.querySelector('[name=recovery]').value),added=Number(dialog.querySelector('[name=added]').value);$('#loss-value').textContent=scale.stable?grams(bag().input+added-scale.value-recovery)+' g':'—';$('#save-weigh').disabled=!scale.stable;}
  function showHandoff() {const b=bag();if(b.state!=='off')return;if(!b.weighing){showWeigh();return;}showDialog('Xác nhận bàn giao Bag',context(b)+`<dl class="detail-list"><div><dt>Sản lượng đạt / lỗi</dt><dd>${b.good} / ${b.ng} chiếc</dd></div><div><dt>Trọng lượng đầu ra</dt><dd>${grams(b.weighing.output)} g</dd></div><div><dt>Thu hồi</dt><dd>${grams(b.weighing.recovery)} g</dd></div><div><dt>Nơi tiếp nhận mẫu</dt><dd>B5 · Trạm tiếp theo</dd></div></dl><p class="context-note">Sau OUT, kết quả trong ngày được cập nhật. Bạn chủ động mở Bag tiếp theo và xác nhận bắt đầu riêng.</p>`,cancel()+submit('Xác nhận bàn giao'),'handoff'); }
  function newRequest(type) {const b=bag();if(b.state==='out'){toast('Bag đã bàn giao. Bạn có thể xem lịch sử yêu cầu.');return;}const titles={return:'Yêu cầu đổi trả',material:'Yêu cầu cấp nguyên liệu',issue:'Báo sự cố',reject:'Báo sai lệch / Từ chối nhận'};let fields='';if(['return','material'].includes(type))fields=`<div class="fields">${field(type==='return'?'Đá / nguyên liệu cần đổi *':'Nguyên liệu cần cấp *','material','','text','required maxlength="100"')}${field('Số lượng *','amount','','number','min="0.001" step="0.001" required')}${noteField('Lý do yêu cầu',true)}</div>`;else fields=noteField(type==='reject'?'Sai lệch / lý do chưa thể nhận':'Mô tả sự cố',true)+(type==='issue'&&['on','ready'].includes(b.state)?'<label class="check"><input type="checkbox" name="block">Tôi cần dừng và chờ xử lý Bag này</label>':'');showDialog(titles[type],context(b)+fields+`<p class="sub">Thông tin công nhân, Bag và công đoạn được điền sẵn. Yêu cầu chỉ được lưu trong bản thử.</p>`,cancel()+submit('Gửi yêu cầu'),'request-'+type); }
  function showRequests() {const rows=[...state.requests].reverse();showDialog('Yêu cầu của tôi',`<p class="sub">${activeRequests().length} yêu cầu đang chờ · Tất cả yêu cầu trong phiên thử</p>${bag().state!=='out'?`<div class="request-tools">${btn(icon('return')+'Đổi trả','return')}${btn(icon('package')+'Cấp NVL','material')}${btn(icon('alert')+'Sự cố','issue')}</div>`:''}${rows.length?rows.map(r=>`<button class="request-card" data-action="request-detail" data-id="${r.id}"><span><strong>${r.id} · ${esc(r.title)}</strong><small>Bag ${r.bagId} · ${time(r.at)}</small></span><span class="badge ${r.status==='done'?'success':'warning'}">${r.status==='done'?'Đã phản hồi':'Chờ xử lý'}</span></button>`).join(''):'<div class="context-note">Chưa có yêu cầu. Bạn có thể tạo yêu cầu gắn với Bag hiện tại.</div>'}`,btn('Đóng','close'),'',true); }
  function requestDetail(id) {const r=state.requests.find(x=>x.id===id);if(!r)return;showDialog(r.id+' · '+esc(r.title),context(bag(r.bagId))+`<dl class="detail-list"><div><dt>Gửi lúc</dt><dd>${time(r.at)}</dd></div><div><dt>Trạng thái</dt><dd>${r.status==='done'?'Đã phản hồi':'Chờ xử lý'}</dd></div>${r.material?`<div><dt>Nguyên liệu</dt><dd>${esc(r.material)}</dd></div><div><dt>Số lượng</dt><dd>${r.amount}</dd></div>`:''}</dl><p class="context-note">${esc(r.note)}</p>${r.status==='done'?'<p class="context-note success">Phản hồi mô phỏng: đã xử lý. Bạn có thể tiếp tục công việc theo trạng thái Bag.</p>':`<div class="demo-sim">Chức năng dành cho bản thử: mô phỏng phản hồi từ bộ phận phụ trách để bạn thử tiếp luồng.${btn('Giả lập đã xử lý','resolve-request','','data-id="'+r.id+'"')}</div>`}`,btn('Danh sách yêu cầu','requests')+btn('Đóng','close'),'',false,r.bagId); }
  function showGuide() {showDialog('Hướng dẫn thao tác',context(bag())+`<ol><li>Kiểm tra mã Bag và số lượng trước khi IN.</li><li>Xem tài liệu kỹ thuật đúng sản phẩm trước khi ON.</li><li>Tạm dừng khi ngừng gia công; báo sự cố khi cần hỗ trợ.</li><li>Kết thúc gia công, khai báo sản lượng và kiểm đếm lỗi.</li><li>Tare, cân đầu ra và thu hồi; xác nhận OUT.</li></ol><p class="context-note">Đây là hướng dẫn luồng mẫu. Bản vẽ và hướng dẫn kỹ thuật sản phẩm chưa được cung cấp.</p>`,btn('Đóng','close')); }
  function showDemo() {showDialog('Chế độ thử',`<p class="sub">Dữ liệu mẫu được lưu ${storage?'trên trình duyệt này':'trong phiên hiện tại'}. Không có giao dịch gửi đến MES thật.</p><div class="demo-options">${btn(icon('wifi')+(state.online?'Giả lập mất kết nối':'Bật lại kết nối mô phỏng'),'toggle-online')}${btn(icon('return')+'Đặt lại ca làm mẫu','reset-confirm')}${btn(icon('book')+'Xem hướng dẫn thử','demo-guide')}</div><p class="context-note">WC minh họa: xử lý một Bag mỗi lần, cân đầu ra sau OFF, chuyển sang Bag tiếp theo sau OUT. Quy tắc thực tế cần theo cấu hình BA.</p>`,btn('Đóng','close')); }
  const requestNames = {return:'Đổi trả',material:'Cấp nguyên liệu',issue:'Sự cố',reject:'Sai lệch khi nhận'};
  function handleAction(action,button) {
    const b=bag();
    switch(action) {
      case 'close': closeDialog();break;
      case 'fullscreen':toggleFullscreen();break;
      case 'view-work': closeDialog();view='work';render();break;
      case 'view-today': closeDialog();view='today';render();break;
      case 'open-current':case 'back-current':closeDialog();view='work';render();break;
      case 'filter':filter=button.dataset.filter;render();break;
      case 'queue':showQueue();break;
      case 'info':showInfo();break;
      case 'history-bag':showInfo(button.dataset.id);break;
      case 'guide':showGuide();break;
      case 'receive':showReceive();break;
      case 'start':showStart();break;
      case 'pause':showPause();break;
      case 'resume':if(b.state==='pause')commit(()=>{stopPause(b);b.state='on';b.runSince=Date.now();event(b,'Tiếp tục gia công · ON');},'Đã tiếp tục gia công trong bản thử.');break;
      case 'finish':showFinish();break;
      case 'result':showResult();break;
      case 'weigh':showWeigh();break;
      case 'handoff':showHandoff();break;
      case 'return':case 'material':case 'issue':case 'reject':newRequest(action);break;
      case 'requests':showRequests();break;
      case 'request-detail':requestDetail(button.dataset.id);break;
      case 'pending-request':{const r=state.requests.find(r=>r.id===b.blockingRequest);r?requestDetail(r.id):showRequests();break;}
      case 'next':if(b.state==='out'&&currentNext())commit(()=>{state.currentId=currentNext().id;},'Đã mở Bag tiếp theo. Chưa tự bắt đầu gia công.');break;
      case 'choice': {const group=button.closest('.choices');group.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===button));group.parentElement.querySelector('[name=reason]').value=button.dataset.value;formError('');break;}
      case 'tare':clearTimeout(scaleTimer);scale={tared:true,stable:false,value:null};$('#scale-weight').innerHTML='0.000 <small>g</small>';$('#scale-status').textContent='2. Đặt mẫu lên cân, rồi bấm Đọc cân';dialog.querySelector('[data-action=read-scale]').disabled=false;updateScale();break;
      case 'read-scale': {
        const value=Number(dialog.querySelector('[name=simWeight]').value);if(!scale.tared||!Number.isFinite(value)||value<0){formError('Nhập giá trị cân mô phỏng từ 0 g trở lên.');return;}
        button.disabled=true;scale.stable=false;$('#scale-status').textContent='Đang chờ số cân ổn định…';updateScale();const id=modalBagId;
        scaleTimer=setTimeout(()=>{if(!dialog.open||modalBagId!==id||!$('#scale-status'))return;scale.value=value;scale.stable=true;$('#scale-weight').innerHTML=grams(value)+' <small>g</small>';$('#scale-status').textContent='Số cân ổn định · Dữ liệu mô phỏng';button.disabled=false;updateScale();},650);break;
      }
      case 'resolve-request': { const r=state.requests.find(x=>x.id===button.dataset.id);if(!r||r.status==='done')return;commit(()=>{r.status='done';r.resolvedAt=Date.now();const rb=bag(r.bagId);event(rb,'Phản hồi mô phỏng: '+r.id+' đã được xử lý');if(rb.blockingRequest===r.id){stopPause(rb);rb.state=rb.beforePending==='on'?'pause':rb.beforePending||'in';if(rb.state==='pause'){rb.pauseSince=Date.now();rb.reason='Đã xử lý sự cố · Chờ bạn tiếp tục';}delete rb.blockingRequest;delete rb.beforePending;}state.notifications.push({at:Date.now(),text:r.id+' đã có phản hồi mô phỏng.'});},'Đã nhận phản hồi mô phỏng.');break;}
      case 'profile':showDialog('Thông tin công nhân',`<dl class="detail-list"><div><dt>Họ tên</dt><dd>Thiên Bụt</dd></div><div><dt>Mã nhân viên</dt><dd>06312</dd></div><div><dt>Vị trí</dt><dd>XSX · Line 01 · B4 · Seat 08</dd></div><div><dt>Máy</dt><dd>M-1233</dd></div></dl><p class="context-note">Phiên công nhân mẫu đã đăng nhập. Scanner, cân và hệ thống xác thực thật chưa được kết nối.</p>`,btn('Đóng','close'));break;
      case 'notifications':showDialog('Thông báo',`<ol class="timeline">${[...state.notifications].reverse().map(n=>`<li><time>${time(n.at)}</time><p>${esc(n.text)}</p></li>`).join('')}<li><time>10:40</time><p>Bag 381746438, 381746439 và 381746440 đã được giao vào hàng chờ mẫu.</p></li></ol>`,btn('Đóng','close'));break;
      case 'demo':showDemo();break;
      case 'toggle-online':commit(()=>state.online=!state.online,state.online?'Đã bật giả lập mất kết nối.':'Đã bật lại kết nối mô phỏng.',true);break;
      case 'reset-confirm':showDialog('Đặt lại ca làm mẫu?',`<p>Toàn bộ thao tác và yêu cầu trong bản thử sẽ được thay bằng dữ liệu mẫu ban đầu.</p>`,cancel()+btn('Đặt lại bản thử','reset','primary'));break;
      case 'reset':commit(()=>{state=seed();view='today';filter='all';query='';},'Đã đặt lại ca làm mẫu.',true);break;
      case 'demo-guide':showDialog('Thử một vòng công việc',`<ol><li>Xác nhận nhận Bag 381746438.</li><li>Bắt đầu gia công, thử tạm dừng rồi tiếp tục.</li><li>Thử tạo yêu cầu hoặc báo sự cố cần chờ xử lý.</li><li>Nhập sản lượng để kết thúc gia công.</li><li>Tare → Đọc cân → Lưu kết quả cân.</li><li>Xác nhận bàn giao, mở Bag tiếp theo.</li><li>Mở Hôm nay để xem số Bag và sản lượng tăng lên.</li></ol><p class="context-note">Bạn có thể thử mất kết nối hoặc đặt lại dữ liệu từ Chế độ thử.</p>`,btn('Đóng','close'));break;
    }
  }
  // Explicit local submission also works in chat iframes that disallow native form navigation.
  document.addEventListener('click',e=>{const submitButton=e.target.closest('button[type=submit]');if(submitButton){e.preventDefault();if(!submitButton.disabled)submitButton.form?.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));return;}const button=e.target.closest('[data-action]');if(button&&!button.disabled)handleAction(button.dataset.action,button);});
  document.addEventListener('submit',e=> {
    if(e.target.id==='scan-form') {e.preventDefault();const code=new FormData(e.target).get('code').trim();if(!code)return;const found=bag(code);if(!found){toast('Không tìm thấy Bag '+code+' trong công việc mẫu.');return;}if(code!==state.currentId){toast('Đang mở Bag '+state.currentId+'. Xem Bag vừa quét ở chế độ tra cứu.');showInfo(code);}else{view='work';render();if(found.state==='in')showReceive();else showInfo(code);}return;}
    const form=e.target.closest('[data-form]');if(!form)return;e.preventDefault();formError('');const invalid=[...form.querySelectorAll('input,textarea')].find(el=>!el.checkValidity());if(invalid){invalid.setAttribute('aria-invalid','true');invalid.focus();formError('Kiểm tra các trường bắt buộc và giá trị số hợp lệ.');return;}
    if(modalBagId!==state.currentId){formError('Bag hiện tại đã thay đổi. Đóng hộp thoại và mở lại.');return;}
    const data=new FormData(form),type=form.dataset.form,b=bag();
    if(type==='receive'&&b.state==='in') {const qty=Number(data.get('qty')),weight=Number(data.get('weight'));if(qty!==b.qty||Math.abs(weight-b.previousWeight)>.0005){formError('Có chênh lệch với dữ liệu bàn giao. Bấm Báo sai lệch để gửi kiểm tra trong luồng mẫu.');return;}commit(()=>{b.receivedQty=qty;b.input=weight;b.receivedAt=Date.now();b.state='ready';event(b,'Đã nhận Bag · IN · '+qty+' chiếc · '+grams(weight)+' g');},'Đã xác nhận IN trong bản thử.');}
    else if(type==='start'&&b.state==='ready')commit(()=>{b.state='on';b.startedAt=Date.now();b.runSince=Date.now();event(b,'Bắt đầu gia công · ON');},'Đã bắt đầu ghi nhận thời gian gia công.');
    else if(type==='pause'&&b.state==='on') {const reason=String(data.get('reason')||'');if(!reason){formError('Chọn lý do tạm dừng.');return;}commit(()=>{stopRunning(b);b.state='pause';b.reason=reason;b.pauseSince=Date.now();event(b,'Tạm dừng · '+reason+(data.get('note')?' · '+data.get('note'):''));},'Đã tạm dừng. Thời gian gia công được giữ lại.');}
    else if(type==='finish'&&b.state==='on') {const good=Number(data.get('good')),ng=Number(data.get('ng'));if(good+ng!==b.receivedQty){formError('Số lượng đạt + lỗi phải bằng '+b.receivedQty+' chiếc đã nhận trong luồng mẫu.');return;}if(ng>0&&!String(data.get('note')).trim()){formError('Nhập ghi chú cho sản phẩm lỗi.');form.querySelector('[name=note]').focus();return;}commit(()=>{stopRunning(b);b.state='off';b.good=good;b.ng=ng;b.offAt=Date.now();event(b,'Kết thúc gia công · OFF · '+good+' đạt / '+ng+' lỗi'+(data.get('note')?' · '+data.get('note'):''));},'Đã OFF. Tiếp theo cân và bàn giao Bag.');}
    else if(type==='weigh'&&b.state==='off') {if(!scale.tared||!scale.stable){formError('Tare và chờ cân ổn định trước khi lưu.');return;}const recovery=Number(data.get('recovery')),added=Number(data.get('added')),loss=b.input+added-scale.value-recovery;if(loss<-.0005){formError('Đầu ra + thu hồi vượt đầu vào + vật tư bổ sung. Kiểm tra lại số cân.');return;}commit(()=>{b.weighing={output:scale.value,recovery,added,loss:Math.max(0,loss),at:Date.now()};event(b,'Lưu cân đầu ra '+grams(scale.value)+' g · Thu hồi '+grams(recovery)+' g');},'Đã lưu kết quả cân trong bản thử. Chưa OUT.');}
    else if(type==='handoff'&&b.state==='off'&&b.weighing)commit(()=>{b.state='out';b.outAt=Date.now();event(b,'Đã bàn giao đến B5 · OUT');},'Đã OUT trong bản thử. Kết quả hôm nay đã cập nhật.');
    else if(type.startsWith('request-')) {const requestType=type.slice(8),note=String(data.get('note')||'').trim();if(!note){formError('Nhập nội dung yêu cầu.');return;}if(b.state==='out'){formError('Bag đã OUT. Chỉ có thể xem lịch sử.');return;}if(requestType==='reject'&&b.state!=='in'){formError('Bag đã được nhận. Hãy dùng Báo sự cố cho phát sinh sau IN.');return;}if(b.state==='pending'&&data.get('block')){formError('Bag đã có yêu cầu chờ xử lý.');return;}commit(()=>{const r={id:'YC-'+String(state.nextRequest++).padStart(3,'0'),bagId:b.id,type:requestType,title:requestNames[requestType],note,material:String(data.get('material')||''),amount:Number(data.get('amount')||0),at:Date.now(),status:'waiting'};state.requests.push(r);event(b,'Tạo '+r.id+' · '+r.title);if(requestType==='reject'||data.get('block')){b.beforePending=b.state;stopRunning(b);b.state='pending';b.reason=note;b.pauseSince=Date.now();b.blockingRequest=r.id;}},'Đã tạo yêu cầu trong bản thử.');}
  });
  document.addEventListener('fullscreenchange',()=>{const button=app.querySelector('[data-action=fullscreen]');if(!button)return;const active=Boolean(document.fullscreenElement);button.innerHTML=icon(active?'minimize':'maximize')+'<span class="fullview-label">'+(active?'Thu nhỏ':'Full view')+'</span>';button.setAttribute('aria-label',active?'Thoát toàn màn hình':'Mở full view');button.setAttribute('aria-pressed',String(active));button.title=active?'Thoát toàn màn hình · Esc':'Mở full view';});
  document.addEventListener('input',e=>{if(e.target.id==='bag-search'){query=e.target.value;$('#bag-rows').innerHTML=rowsHtml();}e.target.removeAttribute('aria-invalid');if(e.target.closest('#dialog'))formError('');if(e.target.name==='simWeight'&&$('#save-weigh')){clearTimeout(scaleTimer);scale.stable=false;$('#scale-status').textContent='Giá trị đã đổi. Bấm Đọc cân để lấy lại số.';dialog.querySelector('[data-action=read-scale]').disabled=!scale.tared;updateScale();}if(['recovery','added'].includes(e.target.name))updateScale();});
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeDialog();});
  dialog.addEventListener('click',e=>{if(e.target!==dialog||dialog.querySelector('form'))return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();});
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')&&e.target.form){e.preventDefault();e.target.form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));return;}if(!e.target.matches('[role=tab]')||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();view=view==='work'?'today':'work';render();app.querySelector('[role=tab][aria-selected=true]')?.focus({preventScroll:true});});
  document.addEventListener('scroll',e=>{const node=e.target;if(!node.classList)return;node.classList.add('is-scrolling');clearTimeout(node._scrollTimer);node._scrollTimer=setTimeout(()=>node.classList.remove('is-scrolling'),700);},true);
  setInterval(()=>{const b=bag();document.querySelectorAll('[data-timer]').forEach(el=>el.textContent=elapsed(el.dataset.timer==='run'?runTime(b):pauseTime(b)));},1000);
  render();
})();
