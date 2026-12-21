/* Complete, isolated visual-review fixtures. No production fallback/field filling. */
window.Sevago = window.Sevago || {};
Sevago.DemoLayout = (() => {
  const item = 'GY11RG033096A00A00CZWW3CZWW3012', mo = 'MO-261200128';
  const enabled = s => s.settings?.demoFullLayout === true && s.settings.demoMode !== false && Sevago.Core.station(s).demo !== false;
  const images = [
    ['assets/products/layout-ring/3d-front.webp','3d'],['assets/products/layout-ring/3d-side.webp','3d'],['assets/products/layout-ring/3d-back.webp','3d'],
    ['assets/products/layout-ring/4d-01.webp','4d'],['assets/products/layout-ring/4d-02.webp','4d'],['assets/products/layout-ring/4d-03.webp','4d']
  ].map(([src,viewType],i)=>({src,viewType,alt:`Nhẫn vàng đính đá · góc ${i+1} · Render Demo`}));
  function fixture(id, label, phase, extra={}) {
    const now=Date.now();
    return Sevago.Mock.enrich({id, item, previousItem:'RG033096-18KW', name:'Nhẫn vàng đính đá', mo,
      wc:'WC-0137',ownerId:'02468',bagType:'SALES_ORDER',bagCategory:'Trang sức đính đá',purity:'18K',color:'Trắng',
      qty:20,receivedQty:20,input:12.5,previousWeight:12.5,weightUnit:'lượng',state:phase,
      valid:true,priority:false,receivedAt:now-1800000,assignedAt:now-2400000,assignedBy:'QC · Demo',startedAt:now-1273000,
      runMs:755000,runSince:phase==='on'?now:null,setupMs:0,pauseMs:518000,pendingMs:320000,legacyWaitMs:0,
      pauseSince:phase==='pause'?now:null,standardMs:1800000,reason:phase==='pause'?'Nghỉ giữa ca · Demo':'Đang gia công mẫu Demo',
      demoLayout:true,demoScenarioLabel:label,demoImages:images,dataOrigin:'synthetic',dataLabel:'Demo Data · Bộ đánh giá layout',
      demoWorkspace:{productionUnit:'Xưởng sản xuất',line:'Line 01',seat:'08'},
      technical:'Kiểm tra số lượng đá, độ chắc của chấu và bề mặt sản phẩm. Hướng dẫn mẫu Demo, không dùng làm tiêu chuẩn MES.',
      productionNote:'Mẫu đầy đủ dùng đánh giá layout cảm ứng. Không phải lệnh sản xuất thật.',
      demoMaterials:[{code:'RUBY-3MM',quantity:(extra.qty || 20)*2,unit:'viên'},{code:'SAPP-2MM',quantity:(extra.qty || 20)*4,unit:'viên'}],
      demoNotes:'QC đã kiểm tra mẫu và bàn giao đủ số lượng · bản ghi Demo đã hoàn thành.',
      weights:[{type:'input',value:12.5,at:now-1800000,source:'mock-scale',reason:'Cân IN mẫu · Demo Data'}],
      events:[{at:now-1800000,text:'IN · Nhận 20 chiếc · Demo'},{at:now-1273000,text:'ON · Bắt đầu gia công · Demo'},{at:now-1000000,text:'PAUSE · Đã ghi nhận 00:03:18 trong ca Demo'},{at:now-600000,text:'Pending · Đã ghi nhận 00:05:20 trong ca Demo'},{at:now,text:phase==='pause'?'PAUSE · Tình huống mẫu đang dừng':'ON · Tiếp tục đồng hồ Demo'}],...extra},0);
  }
  function seed(s) {
    if (!enabled(s)) return;
    if (s.bags.some(b=>b.id==='SO-261100037' && !b.demoLayout)) return;
    // Separate mock masters; never overwrite MES records or an existing draft.
    const ex=Sevago.ExchangeData;
    ex.mos[mo] ||= {qty:20,item,material:'Vàng',purity:'18K',color:'Trắng',stamps:ex.mos['MO-123'].stamps};
    ex.mos['MO-DEMO-LAYOUT-200'] ||= {...ex.mos[mo],qty:200};
    ex.items[item] ||= JSON.parse(JSON.stringify(ex.items[ex.mos['MO-123'].item]));
    if (s.demoLayoutBank) return;
    s.demoLayoutBank=[fixture('SO-261100037','Đầy đủ · Đang ON','on'),fixture('DEMO-LAYOUT-PAUSE','Đang PAUSE','pause'),
      fixture('DEMO-LAYOUT-OVERTIME','Vượt tiêu chuẩn','on',{runMs:2450000}),
      fixture('DEMO-LAYOUT-LARGE','Số lượng lớn · 200 chiếc','on',{qty:200,receivedQty:200,mo:'MO-DEMO-LAYOUT-200'}),
      fixture('DEMO-LAYOUT-EXCHANGE','Có yêu cầu đổi trả đá','pause',{reason:'Chờ đổi trả đá · Demo'})];
    s.demoLayoutActiveId='SO-261100037';
    s.bags.push(s.demoLayoutBank[0]);s.activeExecutionBagId='SO-261100037';s.currentId='SO-261100037';
    const b=s.demoLayoutBank.at(-1),as={...s,bags:[b],activeExecutionBagId:b.id,auth:{...s.auth,workerId:b.ownerId,authenticated:true,locked:false,workspaceConfirmed:true}};
    const draft=Sevago.Exchange.create(as,b,'stone');Sevago.Exchange.addLine(b,draft,1,'RUBY-3MM');draft.pieces[0].lines[0].other=2;
    // Seed stock includes the two already reserved pieces of this history fixture.
    as.exchange.stock.stone['RUBY-3MM'] += 2;
    const t=Sevago.ExchangeService.submit(as,b,draft);Sevago.ExchangeService.allocate(as,t.id);
  }
  function activate(s,id) {
    if(!enabled(s)) throw Error('Chỉ có trong Demo layout đầy đủ.');
    if(!s.demoLayoutBank.some(x=>x.id===id))throw Error('Không tìm thấy tình huống Demo.');
    const old=s.bags.find(x=>x.demoLayout);if(old){const i=s.demoLayoutBank.findIndex(x=>x.id===old.id);s.demoLayoutBank[i]=old;}
    const b=s.demoLayoutBank.find(x=>x.id===id);
    s.bags=s.bags.filter(x=>!x.demoLayout);s.bags.push(b);s.demoLayoutActiveId=id;s.activeExecutionBagId=id;s.currentId=id;
  }
  function media(b,s) {return enabled(s)&&b.demoLayout ? {images:b.demoImages,demo:true,label:'Render cùng mẫu nhẫn · 3 góc/nhóm',credit:'SEVAGO Demo · Procedural 3D model; 4D là chuỗi góc mô phỏng, không phải tài liệu MES'} : null;}
  return {seed,activate,enabled,media};
})();
