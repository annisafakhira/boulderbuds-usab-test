/* BoulderBuds — Figma prototype runtime (rendered from exported Figma data) */
(function(){
const D=window.BB, V=D.vars.vars, COLS={}; D.vars.cols.forEach(c=>COLS[c.id]=c);
const FR={}, BYCODE={}; D.frames.forEach(f=>{ FR[f.i]=f; BYCODE[f.n.split(' ')[0]]=f; });
const VN={}; for(const id in V) VN[V[id].n]=id;
const cssVar=id=>'--v'+id.replace('VariableID:','').replace(/[:;]/g,'-');
const WT={Regular:400,Medium:500,'Semi Bold':600,SemiBold:600,Bold:700,'Extra Bold':800,ExtraBold:800};
const LHA={'Inter':1.21,'Plus Jakarta Sans':1.26};
const JM={MIN:'flex-start',CENTER:'center',MAX:'flex-end',SPACE_BETWEEN:'space-between'}, AM={MIN:'flex-start',CENTER:'center',MAX:'flex-end',BASELINE:'baseline'};

const P={rt:{},mode:{},hist:[],base:null,ovs:[],alt:{},root:null,hot:false,on:()=>{},busy:0};
window.PROTO=P;
function rawVal(id){ const v=V[id]; if(!v) return undefined; const col=COLS[v.c]; const mid=P.mode[v.c]||col.def; let x=v.m[mid]; if(x===undefined) x=Object.values(v.m)[0]; return x; }
function val(id){ if(id in P.rt) return P.rt[id]; const x=rawVal(id); if(x&&typeof x==='object'&&x.type==='VARIABLE_ALIAS') return val(x.id); return x; }
const eq=(a,b)=>String(a)===String(b);
function ev(d){ if(d==null) return undefined;
  if(d.type==='VARIABLE_ALIAS') return val((d.value&&d.value.id)||d.id);
  if(d.type==='EXPRESSION'){ const e=d.value, a=e.expressionArguments.map(ev);
    switch(e.expressionFunction){
      case 'ADDITION': return (typeof a[0]==='string'||typeof a[1]==='string')?String(a[0])+String(a[1]):(+a[0])+(+a[1]);
      case 'SUBTRACTION': return a[0]-a[1]; case 'MULTIPLICATION': return a[0]*a[1]; case 'DIVISION': return a[0]/a[1];
      case 'EQUALS': return eq(a[0],a[1]); case 'NOT_EQUAL': return !eq(a[0],a[1]);
      case 'LESS_THAN': return +a[0]<+a[1]; case 'LESS_THAN_OR_EQUAL': return +a[0]<=+a[1];
      case 'GREATER_THAN': return +a[0]>+a[1]; case 'GREATER_THAN_OR_EQUAL': return +a[0]>=+a[1];
      case 'AND': return truthy(a[0])&&truthy(a[1]); case 'OR': return truthy(a[0])||truthy(a[1]);
      case 'NOT': return !truthy(a[0]); case 'NEGATE': return -a[0];
    } return undefined; }
  return d.value; }
const truthy=x=>x===true||x==='true'||(typeof x==='number'&&x!==0);
const fmt=x=>typeof x==='number'?(Number.isInteger(x)?String(x):String(Math.round(x*100)/100)):String(x==null?'':x);
P.val=val; P.byName=n=>val(VN[n]); P.setByName=(n,x)=>{ P.rt[VN[n]]=x; }; P.VN=VN; P.FR=FR; P.BYCODE=BYCODE;

function hex(c){ const h=x=>Math.round(x*255).toString(16).padStart(2,'0'); return '#'+h(c.r)+h(c.g)+h(c.b)+((c.a!=null&&c.a<1)?h(c.a):''); }
function applyColors(){ if(!P.root) return; for(const id in V){ if(V[id].t!=='COLOR') continue; const c=val(id); if(c&&typeof c==='object'&&'r' in c) P.root.style.setProperty(cssVar(id),hex(c)); } }
P.applyColors=applyColors;

function pc(p){ if(p.v){ const b='var('+cssVar(p.v)+','+p.c.slice(0,7)+')'; return (p.o!=null&&p.o<1)?'color-mix(in srgb,'+b+' '+Math.round(p.o*100)+'%,transparent)':b; } return p.c; }
function grad(p,w,h){ const m=p.m; const a=m[0][0],b=m[0][1],c=m[0][2],d=m[1][0],e=m[1][1],f=m[1][2]; const det=a*e-b*d||1;
  const inv=(gx,gy)=>{ const x=gx-c, y=gy-f; return [(e*x-b*y)/det*w, (-d*x+a*y)/det*h]; };
  const S=inv(0,0.5), E=inv(1,0.5); const dx=E[0]-S[0], dy=E[1]-S[1]; const th=Math.atan2(dx,-dy); const ux=Math.sin(th), uy=-Math.cos(th);
  const L=Math.abs(w*Math.sin(th))+Math.abs(h*Math.cos(th))||1; const C=[w/2,h/2];
  const stops=p.st.map(s=>{ const Px=S[0]+s.p*dx, Py=S[1]+s.p*dy; const pos=((Px-C[0])*ux+(Py-C[1])*uy)/L+0.5; const col=s.v?'var('+cssVar(s.v)+','+s.c.slice(0,7)+')':s.c; return col+' '+(pos*100).toFixed(2)+'%'; });
  if(p.t==='GRADIENT_RADIAL') return 'radial-gradient('+p.st.map(s=>s.c+' '+(s.p*100)+'%').join(',')+')';
  return 'linear-gradient('+(th*180/Math.PI).toFixed(2)+'deg,'+stops.join(',')+')'; }
function bgOf(fills,w,h){ const L=[]; for(let i=fills.length-1;i>=0;i--){ const p=fills[i];
    if(p.k==='s') L.push('linear-gradient('+pc(p)+','+pc(p)+')');
    else if(p.k==='g') L.push(grad(p,w,h));
    else if(p.k==='i'&&p.u){ const sz=p.sm==='FIT'?'contain':p.sm==='TILE'?'auto':'cover'; L.push('url('+p.u+') center/'+sz+(p.sm==='TILE'?' repeat':' no-repeat')); } }
  if(L.length===1&&fills.length===1&&fills[0].k==='s') return {color:pc(fills[0])};
  return {img:L.join(',')}; }

/* ikon yang gagal diekspor dari Figma (tersembunyi saat ekspor) → pakai SVG ikon bernama sama dari layar lain, diwarnai ulang */
const DONOR={}; (function scan(n){ if(!n||typeof n!=='object') return; if(/^Icon\//.test(n.n||'')&&n.svg!=null&&!(n.n in DONOR)) DONOR[n.n]=n.svg; (Array.isArray(n.k)?n.k:[]).forEach(scan); if(n.opts) n.opts.forEach(o=>scan(o.node)); })({k:D.frames});
function fixIcon(t){ if(!t.err||!/^Icon\//.test(t.n||'')||!(t.n in DONOR)) return; let svg=D.svg[DONOR[t.n]]; const c=(Array.isArray(t.k)?t.k:[]).map(k=>k.s&&k.s.p&&k.s.p[0]).find(Boolean);
  if(c){ const col=pc(c); svg=svg.replace(/stroke:var\([^,]+,#[0-9a-fA-F]+\)/g,'stroke:'+col).replace(/stroke="#[0-9a-fA-F]+"/g,'stroke="'+col+'"'); }
  t.t='S'; t._svg=svg; delete t.k; delete t.err; }
function build(t,par,lay,altOf){
  if(t.t==='A') return buildAlt(t,par,lay);
  fixIcon(t);
  const el=document.createElement('div'); el._t=t; const s=el.style; s.boxSizing='border-box';
  const pAuto=par&&par.L&&!t.ab; const isT=t.t==='T';
  let sh=t.sh, sv=t.sv;
  if(isT){ if(t.ar==='WIDTH_AND_HEIGHT'){ if(sh!=='F') sh='H'; if(sv!=='F') sv='H'; } else if(t.ar==='HEIGHT'){ if(sv!=='F') sv='H'; if(!sh) sh='X'; } else { sh=sh||'X'; sv=sv||'X'; } }
  if(!par){ s.position='relative'; s.width=t.w+'px'; s.height=t.h+'px'; }
  else if(!pAuto){ s.position='absolute'; s.left=t.x+'px'; if(sv==='H'&&t.h>=120&&Math.abs(t.y+t.h-par.h)<1){ s.top='auto'; s.bottom='0px'; } else s.top=t.y+'px'; s.width=(sh==='H')?'auto':t.w+'px'; s.height=(sv==='H')?'auto':t.h+'px'; }
  else { s.position='relative'; s.flexShrink='0'; const dir=par.L.m;
    if(sh==='F'){ if(dir==='H'){ s.flex='1 1 0'; s.minWidth='0'; } else s.alignSelf='stretch'; } else if(sh==='H'){ } else s.width=t.w+'px';
    if(sv==='F'){ if(dir==='V'){ s.flex='1 1 0'; s.minHeight='0'; } else s.alignSelf='stretch'; } else if(sv==='H'){ } else s.height=t.h+'px'; }
  if(t.minWidth!=null) s.minWidth=t.minWidth+'px'; if(t.maxWidth!=null) s.maxWidth=t.maxWidth+'px';
  if(t.minHeight!=null) s.minHeight=t.minHeight+'px'; if(t.maxHeight!=null) s.maxHeight=t.maxHeight+'px';
  if(t.op!=null) s.opacity=t.op;
  if(t.rot) { s.transformOrigin='0 0'; s.transform='rotate('+(-t.rot)+'deg)'; }
  if(isT) buildText(el,t,sh);
  else if(t.t==='S'){ el.innerHTML=t._svg||D.svg[t.svg]; el.className='svg'; }
  else {
    if(t.f){ const b=bgOf(t.f,t.w,t.h); if(b.color) s.backgroundColor=b.color; else s.background=b.img; }
    if(t.el) s.borderRadius='50%'; else if(t.r!=null) s.borderRadius=Array.isArray(t.r)?t.r.map(x=>x+'px').join(' '):t.r+'px';
    const sh2=[];
    if(t.s){ const col=pc(t.s.p[t.s.p.length-1]);
      if(t.s.ws){ const [a,b,c,d]=t.s.ws; const k=document.createElement('div'); k.className='stk'; k.style.borderStyle=t.s.d?'dashed':'solid'; k.style.borderColor=col; k.style.borderWidth=a+'px '+b+'px '+c+'px '+d+'px'; el._stk=k; }
      else if(t.s.w){ const w=t.s.w; s.outline=w+'px '+(t.s.d?'dashed':'solid')+' '+col; s.outlineOffset=(t.s.al==='INSIDE'?-w:t.s.al==='CENTER'?-w/2:0)+'px'; } }
    for(const e of (t.fx||[])){ if(e.t==='DROP_SHADOW') sh2.push((e.x||0)+'px '+(e.y||0)+'px '+(e.b||0)+'px '+(e.s||0)+'px '+e.c); else if(e.t==='INNER_SHADOW') sh2.push('inset '+(e.x||0)+'px '+(e.y||0)+'px '+(e.b||0)+'px '+(e.s||0)+'px '+e.c); else if(e.t==='LAYER_BLUR') s.filter='blur('+(e.b/2)+'px)'; else if(e.t==='BACKGROUND_BLUR') s.backdropFilter=s.webkitBackdropFilter='blur('+(e.b/2)+'px)'; }
    if(sh2.length) s.boxShadow=sh2.join(',');
    if(t.clip) s.overflow='hidden';
    if(t.scr==='V'){ s.overflowY='auto'; s.overflowX='hidden'; el.classList.add('scr'); } else if(t.scr==='H'){ s.overflowX='auto'; s.overflowY='hidden'; el.classList.add('scr'); } else if(t.scr==='B'){ s.overflow='auto'; el.classList.add('scr'); }
    if(t.L){ s.display='flex'; s.flexDirection=t.L.m==='H'?'row':'column'; const sb=t.L.pa==='SPACE_BETWEEN'; s.gap=sb?'0':t.L.g+'px'; s.padding=t.L.p.map(x=>x+'px').join(' '); s.justifyContent=JM[t.L.pa]||'flex-start'; s.alignItems=AM[t.L.ca]||'flex-start';
      if(t.L.wr){ s.flexWrap='wrap'; s.alignContent='flex-start'; s.rowGap=(t.L.cg||0)+'px'; s.columnGap=sb?'0':t.L.g+'px'; } }
    for(const k of (t.k||[])){ const c=build(k,t,lay); if(c) el.appendChild(c); }
    if(el._stk) el.appendChild(el._stk);
  }
  if(t.rx){ const clk=t.rx.filter(r=>r.tr&&(r.tr.type==='ON_CLICK'||r.tr.type==='ON_PRESS')); if(clk.length){ el._click=clk; el.classList.add('rx'); }
    const tm=t.rx.filter(r=>r.tr&&r.tr.type==='AFTER_TIMEOUT'); if(tm.length){ el._timer=tm; lay.timed.push(el); } }
  el._disp=s.display||'';
  if(t.vv||t.cv) lay.dyn.push(el);
  return el; }

function buildText(el,t,sh){ const s=el.style; s.display='flex'; s.flexDirection='column'; s.justifyContent={T:'flex-start',C:'center',B:'flex-end'}[t.av]||'flex-start';
  const inn=document.createElement('div'); el.appendChild(inn); const nowrap=sh==='H';
  inn.style.whiteSpace=nowrap?'pre':'pre-wrap'; inn.style.textAlign={L:'left',C:'center',R:'right',J:'justify'}[t.ah]||'left';
  const f0=t.sg[0]||{ff:'Inter',fs:'Regular',z:12}; styleSeg(inn,f0);
  if(t.tr){ inn.style.overflow='hidden'; if(t.tr===1&&nowrap){ inn.style.textOverflow='ellipsis'; } else { inn.style.display='-webkit-box'; inn.style.webkitBoxOrient='vertical'; inn.style.webkitLineClamp=String(t.tr); } }
  el._inn=inn; setText(el,null); }
function styleSeg(e,g){ const s=e.style; s.fontFamily='"'+g.ff+'",sans-serif'; s.fontWeight=WT[g.fs]||400; s.fontSize=g.z+'px'; s.lineHeight=g.lh!=null?g.lh+'px':String(LHA[g.ff]||1.2); if(g.ls) s.letterSpacing=g.ls+'px';
  const f=(g.f||[])[0]; if(f&&f.k==='s') s.color=pc(f); if(g.td) s.textDecoration=g.td==='UNDERLINE'?'underline':'line-through'; if(g.tc) s.textTransform={UPPER:'uppercase',LOWER:'lowercase',TITLE:'capitalize'}[g.tc]||''; }
function setText(el,txt){ const t=el._t, inn=el._inn; inn.textContent='';
  if(txt!=null){ inn.textContent=txt; return; }
  if(t.sg.length===1){ inn.textContent=t.sg[0].c; return; }
  for(const g of t.sg){ const sp=document.createElement('span'); styleSeg(sp,g); sp.textContent=g.c; inn.appendChild(sp); } }

function buildAlt(t,par,lay){ const w=document.createElement('div'); w.style.display='contents'; w._alt=t; w._opts={};
  for(const o of t.opts){ const c=build(o.node,par,lay); if(!c) continue; c._altKey=o.key; c._altW=w; w._opts[o.key]=c; w.appendChild(c); }
  lay.alts.push(w); return w; }
function altActive(w){ const t=w._alt; if(t.k==='v') return String(val(t.v)); return P.alt[t.i]||t.cur; }

function refreshLayer(lay){
  for(const w of lay.alts){ const k=altActive(w); const okV=!w._alt.vv||truthy(val(w._alt.vv)); let any=false;
    for(const key in w._opts){ const c=w._opts[key]; const on=okV&&key===k; c._altOn=on; if(on) any=true; } if(!any&&okV){ const f=Object.keys(w._opts)[0]; if(f&&!(k in w._opts)) w._opts[f]._altOn=true; } }
  for(const w of lay.alts) for(const key in w._opts){ const c=w._opts[key]; const vis=c._altOn&&(!c._t.vv||truthy(val(c._t.vv))); c.style.display=vis?c._disp:'none'; }
  for(const el of lay.dyn){ const t=el._t; if(el._altKey!==undefined) continue; if(t.vv) el.style.display=truthy(val(t.vv))?el._disp:'none'; if(t.cv) setText(el,fmt(val(t.cv))); }
  for(const el of lay.dyn){ if(el._altKey!==undefined&&el._t.cv) setText(el,fmt(val(el._t.cv))); }
  for(const el of lay.timed){ if(!el._sched&&isShown(el,lay)) schedule(el,lay); }
  layoutInputs(lay);
}
function isShown(el,lay){ let n=el; while(n&&n!==lay.el){ if(n.style&&n.style.display==='none') return false; n=n.parentElement; } return !!n; }
function schedule(el,lay){ el._sched=true; for(const r of el._timer){ const id=setTimeout(()=>{ if(!lay.alive||!isShown(el,lay)){ el._sched=false; return; } run(r.ac,el,lay); },(r.tr.timeout||0)*1000); lay.tids.push(id); } }
function refreshAll(){ applyColors(); if(P.base) refreshLayer(P.base); P.ovs.forEach(refreshLayer); }
P.refresh=refreshAll;

function mount(f,isOv){ const lay={f,dyn:[],alts:[],timed:[],tids:[],alive:true}; const wrap=document.createElement('div'); wrap.className='layer'+(isOv?' ov':'');
  if(isOv){ const bg=f.ov&&f.ov.bg; if(bg&&bg.type==='SOLID_COLOR'&&bg.color) wrap.style.background=hex(bg.color); }
  const el=build(f,null,lay); el.style.position='absolute'; el.style.left=((390-f.w)/2)+'px'; el.style.top=((844-f.h)/2)+'px';
  if(!isOv) { el.style.left='0'; el.style.top='0'; }
  if(isOv&&f.ov&&f.ov.bi==='CLOSE_ON_CLICK_OUTSIDE') wrap.addEventListener('click',e=>{ if(e.target===wrap){ closeTop(); P.on('close',{}); } });
  wrap.appendChild(el); lay.el=wrap; lay.fe=el; P.root.appendChild(wrap); refreshLayer(lay); setupInputs(lay); return lay; }

/* ---------- kolom yang bisa diketik sungguhan ---------- */
P.typed={};
const RULE={ email:v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), sandi:v=>v.length>=8, any:v=>v.trim().length>0 };
const kindOf=n=>/Sandi/.test(n)?'sandi':/Email/.test(n)?'email':'any';
const named=(root,n)=>{ const o=[]; (function w(e){ for(const c of e.children){ if(c._t&&c._t.n===n) o.push(c); w(c); } })(root); return o; };
const textIn=e=>{ let r=null; (function w(x){ if(r) return; if(x._inn){ r=x; return; } for(const c of x.children) w(c); })(e); return r; };
const shown=e=>e&&e.style.display!=='none';
function written(acts,o){ for(const a of acts||[]){ if(a.type==='SET_VARIABLE'&&a.variableId) o.add(a.variableId); if(a.type==='CONDITIONAL') a.conditionalBlocks.forEach(b=>written(b.actions,o)); } return o; }
function mkInput(tag,src,ph,cls){ const i=document.createElement(tag); i.className='ty'+(cls?' '+cls:''); i.autocomplete='off'; i.spellcheck=false; i.setAttribute('autocorrect','off');
  if(src){ const s=src.style; i.style.fontFamily=s.fontFamily; i.style.fontSize=s.fontSize; i.style.fontWeight=s.fontWeight; i.style.lineHeight=s.lineHeight; }
  if(ph!=null) i.placeholder=ph; return i; }
function place(i,host,anchor,pad){ let x=0,y=0,e=anchor; while(e&&e!==host){ x+=e.offsetLeft; y+=e.offsetTop; e=e.offsetParent; }
  pad=pad||[0,0,0,0]; i.style.left=(x+pad[3])+'px'; i.style.top=(y+pad[0])+'px'; i.style.width=(anchor.offsetWidth-pad[1]-pad[3])+'px'; i.style.height=(anchor.offsetHeight-pad[0]-pad[2])+'px'; }
function hostOf(e){ let h=e.parentElement; while(h&&h.style.display==='contents') h=h.parentElement; return h; }
function tapInfo(i){ P.on('tap',{hit:true,name:i._name,screen:P.cur()}); }
function setupInputs(lay){ lay.inputs=[]; lay.hide=[]; const code=lay.f.n.split(' ')[0], fe=lay.fe;
  /* 1. kolom formulir (komponen Input_* dengan varian Default/Focus/Valid/Error) */
  for(const w of lay.alts){ const t=w._alt; if(!/^Input_/.test(t.n||'')||t.k!=='v') continue;
    const opts=w._opts, vid=t.v, keys=Object.keys(opts), acts=((opts[keys[0]]._click||[])[0]||{}).ac||[];
    const wr=written(acts,new Set()); wr.delete(vid);
    const field=k=>opts[k]&&named(opts[k],'Field')[0], val=k=>field(k)&&textIn(field(k));
    const def=val('Default')||val(keys[0]), fil=val('Filled')||def;
    const h0=Math.min(...keys.map(k=>opts[k]._t.h||999));
    for(const k of keys){ const o=opts[k]; o._click=null; o.classList.remove('rx'); o._tyW=w; const v=val(k); if(v) v.style.visibility='hidden';
      /* pesan error tidak mendorong elemen di bawahnya: tinggi kolom tetap, pesan diletakkan di celah bawah */
      if(o._t.h>h0){ o.style.height=h0+'px'; o.style.overflow='visible'; for(const hp of named(o,'Helper')){ hp.style.position='absolute'; hp.style.left='0'; hp.style.top=(h0+1)+'px'; } } }
    const kind=kindOf(t.n), key=code+'|'+t.n;
    const i=mkInput('input',def&&def._inn,def?def._inn.textContent:'');
    i.type=kind==='sandi'?'password':kind==='email'?'email':'text'; if(kind==='email'){ i.inputMode='email'; i.autocapitalize='off'; }
    i.style.color=fil?fil._inn.style.color:''; if(def) i.style.setProperty('--ph',def._inn.style.color);
    i._name=t.n; i.value=P.typed[key]||''; w._ty=i;
    const host=hostOf(w); host.appendChild(i);
    let focused=false;
    const sync=async()=>{ const v=i.value; P.typed[key]=v; const ok=RULE[kind](v);
      wr.forEach(id=>{ delete P.rt[id]; });
      if(ok){ for(const a of acts) await act(a,i,lay); }
      P.rt[vid]=focused?'Focus':ok?'Valid':v?'Filled':'Default';
      refreshAll(); P.on('change',{}); };
    i.addEventListener('focus',()=>{ focused=true; sync(); });
    i.addEventListener('blur',()=>{ focused=false; sync(); });
    i.addEventListener('input',sync);
    i.addEventListener('keydown',e=>{ if(e.key==='Enter') i.blur(); });
    lay.inputs.push({i,pos:()=>{ const vis=keys.map(k=>opts[k]).find(shown); const f=vis&&named(vis,'Field')[0]; if(f){ place(i,host,f,[0,36,0,14]); i.style.display=''; } else i.style.display='none'; }});
  }
  /* 2. kotak kode undangan (6 karakter) */
  for(const box of named(fe,'CodeBoxes_Kosong')){ const acts=((box._click||[])[0]||{}).ac||[]; box._click=null; box.classList.remove('rx');
    const cells=[1,2,3,4,5,6].map(n=>textIn(named(box,'Box'+n)[0]));
    const host=hostOf(box), i=mkInput('input',null,'','code'); i.maxLength=6; i.autocapitalize='characters'; i._name='CodeBoxes_Kosong'; host.appendChild(i);
    const err=document.createElement('div'); err.className='ty-err'; err.textContent='Kode tidak ditemukan. Cek lagi kodenya, ya.'; host.appendChild(err);
    let focused=false;
    const draw=()=>{ const v=i.value; cells.forEach((c,n)=>{ if(c) setText(c,v[n]||(focused&&n===v.length?'|':' ')); }); };
    i.addEventListener('focus',()=>{ focused=true; draw(); }); i.addEventListener('blur',()=>{ focused=false; draw(); });
    i.addEventListener('input',async()=>{ i.value=i.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6); draw(); err.style.display='none';
      if(i.value.length===6){ if(i.value==='BD7K14'){ i.blur(); for(const a of acts) await act(a,i,lay); refreshAll(); P.on('change',{}); } else err.style.display='block'; } });
    lay.inputs.push({i,pos:()=>{ if(shown(box)){ place(i,host,box); place(err,host,box); err.style.top=(parseFloat(err.style.top)+box.offsetHeight+8)+'px'; err.style.height='auto'; i.style.display=''; } else { i.style.display='none'; err.style.display='none'; } }}); }
  /* 3. kolom cari */
  for(const bar of named(fe,'SearchBar')){ const tx=textIn(bar); if(!tx) continue; tx.style.visibility='hidden';
    const host=hostOf(bar), i=mkInput('input',tx._inn,tx._inn.textContent); i.type='search'; i._name='SearchBar'; i.style.setProperty('--ph',tx._inn.style.color); i.style.color='inherit'; host.appendChild(i);
    lay.inputs.push({i,pos:()=>{ place(i,host,bar,[0,14,0,tx.offsetLeft]); }}); }
  /* 4. kolom pesan chat */
  for(const box of named(fe,'Input_Message')){ const tx=textIn(box); if(!tx) continue; const acts=((box._click||[])[0]||{}).ac||null; box._click=null; box.classList.remove('rx'); tx.style.visibility='hidden';
    const row=box.parentElement, fill=named(row,'Input_Message_Terisi')[0], send=row&&[...row.children].find(c=>c._t&&/Send/.test(c._t.n));
    if(fill){ lay.hide.push(fill);  }
    const host=hostOf(box), i=mkInput('input',tx._inn,tx._inn.textContent); i._name='Input_Message'; i.style.setProperty('--ph',tx._inn.style.color); i.style.color='inherit'; host.appendChild(i);
    const bubble=[...fe.querySelectorAll('*')].filter(e=>e._inn&&e._inn.textContent==='Siap, aku ikut ya!'&&!(fill&&fill.contains(e)));
    i.addEventListener('input',()=>{ const v=i.value.trim(); if(acts){ if(v) P.setByName('03F Chat/sedang diketik',true); else P.setByName('03F Chat/sedang diketik',false); }
      bubble.forEach(b=>setText(b,v||'Siap, aku ikut ya!')); refreshAll(); });
    i.addEventListener('keydown',e=>{ if(e.key==='Enter'&&send){ send.dispatchEvent(new MouseEvent('click',{bubbles:true})); } });
    if(send) send.addEventListener('click',()=>setTimeout(()=>{ if(P.byName('03F Chat/pesan terkirim')===true) i.value=''; },0));
    lay.inputs.push({i,pos:()=>{ if(shown(box)){ place(i,host,box,[0,14,0,14]); i.style.display=''; } else i.style.display='none'; }}); }
  /* 5. catatan ajakan (opsional) */
  if(code==='06'){ const lbl=[...fe.querySelectorAll('*')].find(e=>e._inn&&e._inn.textContent==='Catatan (opsional)'); const box=lbl&&lbl.parentElement&&[...lbl.parentElement.children].find(c=>c!==lbl);
    if(box){ const tx=textIn(box); tx.style.visibility='hidden'; const host=hostOf(box), i=mkInput('textarea',tx._inn,'mis. '+tx._inn.textContent); i._name='Catatan'; i.style.setProperty('--ph',tx._inn.style.color); i.style.color='inherit'; host.appendChild(i);
      lay.inputs.push({i,pos:()=>place(i,host,box,[11,14,11,14])}); } }
  /* gabung grup publik: tombol Gabung di semua kartu Cari Grup aktif (di Figma baru kartu pertama yang punya interaksi) */
  if(code==='02F'){ const cards=['Card_Group_JumatUI','Card_Group_Pemula','Card_Group_Weekend'].map(n=>named(fe,n)[0]).filter(Boolean);
    const src=cards.map(c=>named(c,'Btn_JoinGroup')[0]).find(b=>b&&b._click);
    cards.forEach(c=>{ const b=named(c,'Btn_JoinGroup')[0]; if(!b||!src) return; const nm=[...c.querySelectorAll('*')].find(e=>e._inn&&e._inn.textContent.trim().length>3); const gname=nm?nm._inn.textContent.trim():'';
      if(!b._click){ b._click=src._click; b.classList.add('rx'); } if(b!==src) b._t=Object.assign({},b._t,{n:'Btn_JoinGroup_'+c._t.n.replace('Card_Group_','')});
      b.addEventListener('click',()=>{ P.joinName=gname; },true); }); }
  if(code==='10C'&&P.joinName){ for(const e of fe.querySelectorAll('*')) if(e._inn&&/Bouldering Jumat UI/.test(e._inn.textContent)) e._inn.textContent=e._inn.textContent.replace('Bouldering Jumat UI',P.joinName); }
  /* chip filter: ukuran tetap saat dipilih (tanda centang tidak menggeser chip lain) */
  for(const w of lay.alts){ if(!/^Chip_/.test(w._alt.n||'')) continue; const os=Object.values(w._opts); const mw=Math.max(...os.map(o=>o._t.w||0)), mh=Math.max(...os.map(o=>o._t.h||0));
    if(os.some(o=>o._t.w!==mw||o._t.h!==mh)) os.forEach(o=>{ o.style.width=mw+'px'; o.style.height=mh+'px'; o.style.justifyContent='center'; o.style.alignItems='center'; }); }
  /* tata letak: tombol utama modal Buat Grup tetap di dasar (tidak bergeser saat link muncul) */
  for(const d of named(fe,'Btn_Modal_Done')){ let n=d; while(n&&n.parentElement&&!(n.parentElement._t&&n.parentElement._t.n==='CreateGroupSheet')) n=n.parentElement; if(n&&n.parentElement) n.style.marginTop='auto'; }
  layoutInputs(lay); }
function layoutInputs(lay){ if(!lay.inputs) return; lay.hide.forEach(e=>e.style.display='none'); lay.inputs.forEach(x=>x.pos()); }
function unmount(lay){ lay.alive=false; lay.tids.forEach(clearTimeout); lay.el.remove(); }
function anim(lay,tr){ if(!tr||!tr.type||tr.type==='INSTANT') return; const d=Math.min((tr.duration||0.2),0.4); const e=lay.el; e.animate([{opacity:0},{opacity:1}],{duration:d*1000,easing:'ease-out'}); }
function code(f){ return f.n.split(' ')[0]; }
function showBase(f,push,tr){ if(push&&P.base) P.hist.push(P.base.f.i); while(P.ovs.length) unmount(P.ovs.pop()); const old=P.base; P.base=mount(f,false); anim(P.base,tr); if(old) unmount(old); P.on('screen',{code:code(f),f}); }
function openOv(f,tr){ const l=mount(f,true); P.ovs.push(l); anim(l,tr); P.on('screen',{code:code(f),f,ov:true}); }
function closeTop(){ const l=P.ovs.pop(); if(l) unmount(l); }
P.cur=()=>P.ovs.length?code(P.ovs[P.ovs.length-1].f):(P.base?code(P.base.f):null);
P.baseCode=()=>P.base?code(P.base.f):null;
P.stackCodes=()=>[P.baseCode()].concat(P.ovs.map(l=>code(l.f)));

async function act(a,src,lay){
  switch(a.type){
    case 'SET_VARIABLE': if(a.variableId) P.rt[a.variableId]=ev(a.variableValue); break;
    case 'SET_VARIABLE_MODE': P.mode[a.variableCollectionId]=a.variableModeId; P.on('mode',{}); break;
    case 'CONDITIONAL': for(const b of a.conditionalBlocks){ if(!b.condition||truthy(ev(b.condition))){ for(const x of b.actions) await act(x,src,lay); break; } } break;
    case 'BACK': if(P.ovs.length) closeTop(); else if(P.hist.length){ const id=P.hist.pop(); showBase(FR[id],false,{type:'DISSOLVE',duration:0.15}); } break;
    case 'CLOSE': if(lay&&P.ovs.includes(lay)){ P.ovs.splice(P.ovs.indexOf(lay),1); unmount(lay); } else closeTop(); break;
    case 'NODE': { const f=FR[a.destinationId];
      if(a.navigation==='CHANGE_TO'){ let n=src; while(n){ if(n._alt&&n._opts&&(a.destinationId in n._opts)){ P.alt[n._alt.i]=a.destinationId; break; } n=n.parentElement; } break; }
      if(!f){ console.warn('missing dest',a.destinationId); break; }
      if(a.navigation==='NAVIGATE') showBase(f,true,a.transition);
      else if(a.navigation==='OVERLAY') openOv(f,a.transition);
      else if(a.navigation==='SWAP'){ if(P.ovs.length){ closeTop(); openOv(f,a.transition); } else showBase(f,false,a.transition); }
      break; }
  } }
async function run(acts,src,lay){ for(const a of acts) await act(a,src,lay); refreshAll(); P.on('change',{}); }
P.run=run;

P.init=function(root){ P.root=root; root.addEventListener('click',e=>{ let n=e.target, hit=null;
    if(n.classList&&n.classList.contains('ty')){ tapInfo(n); return; }
    for(let q=n;q&&q!==root;q=q.parentElement){ if(q._tyW&&q._tyW._ty){ const i=q._tyW._ty; tapInfo(i); i.focus(); return; } } while(n&&n!==root){ if(n._click){ hit=n; break; } n=n.parentElement; }
    const lay=hit?[P.base].concat(P.ovs).find(l=>l&&l.el.contains(hit)):null;
    P.on('tap',{hit:!!hit,name:hit?hit._t.n:null,x:e.offsetX,y:e.offsetY,screen:P.cur()});
    if(hit){ for(const r of hit._click) run(r.ac,hit,lay); } }); };
P.reset=function(startCode,preset){ P.rt={}; P.typed={}; P.joinName=null; if(document.activeElement&&document.activeElement.classList.contains('ty')) document.activeElement.blur(); P.mode={}; P.alt={}; P.hist=[]; while(P.ovs.length) unmount(P.ovs.pop()); if(P.base){ unmount(P.base); P.base=null; }
  if(preset) for(const k in preset) P.setByName(k,preset[k]);
  applyColors(); showBase(BYCODE[startCode],false,null); };
P.go=function(c){ const f=BYCODE[c]; if(!f) return; if(f.sec===5&&P.base) openOv(f); else showBase(f,true); refreshAll(); };
P.setHot=function(on){ P.hot=on; P.root.classList.toggle('hot',on); };
})();
