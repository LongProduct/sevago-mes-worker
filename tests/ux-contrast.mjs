// Browser-side contrast probe for visible text. Native disabled controls are exempt.
export function auditContrast() {
 const rgb=s=>{const m=s.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,0];};
 const lum=c=>c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
 const root=document.querySelector('dialog[open]')||document.querySelector('#app'),bad=[];
 for(const el of root.querySelectorAll('*')){
  const r=el.getBoundingClientRect();if(el.children.length||!el.textContent.trim()||r.width===0||r.height===0||r.top>=innerHeight||r.bottom<=0||el.closest(':disabled,[aria-disabled=true]')||el.namespaceURI==='http://www.w3.org/2000/svg'||['STYLE','SCRIPT','OPTION'].includes(el.tagName))continue;
  const cs=getComputedStyle(el);if(cs.visibility==='hidden')continue;
  let bg=[255,255,255];const ancestors=[];for(let p=el;p;p=p.parentElement)ancestors.unshift(p);
  for(const p of ancestors){const c=rgb(getComputedStyle(p).backgroundColor),a=c[3]??1;bg=bg.map((v,i)=>c[i]*a+v*(1-a));}
  const fg=rgb(cs.color),a=fg[3]??1,f=fg.slice(0,3).map((v,i)=>v*a+bg[i]*(1-a)),L=[lum(f),lum(bg)].sort((a,b)=>b-a),ratio=(L[0]+.05)/(L[1]+.05),large=parseFloat(cs.fontSize)>=24||(parseFloat(cs.fontSize)>=18.66&&+cs.fontWeight>=700);
  if(ratio<(large?3:4.5)-.01)bad.push({text:el.textContent.trim().slice(0,50),cls:el.className,ratio:+ratio.toFixed(2),fg:cs.color,bg});
 }
 return bad;
}
