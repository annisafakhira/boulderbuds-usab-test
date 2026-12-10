/* BoulderBuds — usability test mandiri (tanpa pewawancara), Wave 3 */
(function(){
const P=window.PROTO, T=window.TASKS, $=id=>document.getElementById(id);
const KEY='bb_usab_w3_self_v1';
const SHEET_URL='https://script.google.com/macros/s/AKfycbxTEZrb-rw_pNECb72dsC4fEN6OwIrDA9iZDnuClfUd-Eg_ORETNZ7SkLxUqgypywZ5yA/exec'; /* web app Google Apps Script → Google Sheets tim */
let DB={sessions:[],results:[],cur:null};
try{ Object.assign(DB,JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){}
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(DB)); }catch(e){} };
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const mmss=ms=>{ const s=Math.floor(ms/1000); return pad(Math.floor(s/60))+':'+pad(s%60); };
const jam=t=>{ const d=new Date(t); return pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds()); };
const tgl=t=>{ const d=new Date(t); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); };
const dtk=ms=>Math.round(ms/100)/10;
const lama=ms=>{ const s=Math.round(ms/1000); return s<60?s+' detik':Math.floor(s/60)+' mnt '+(s%60)+' dtk'; };
function toast(m){ const t=$('toast'); t.textContent=m; t.classList.add('show'); clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove('show'),2600); }
function view(id){ document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id===id)); window.scrollTo(0,0); if(id==='vTask') requestAnimationFrame(fit); }
const sess=()=>DB.sessions.find(s=>s.id===DB.cur)||null;
const resOf=sid=>{ const m={}; DB.results.filter(r=>r.sesi===sid).forEach(r=>{ m[r.task]=r; }); return m; };

/* ---------- prototipe ---------- */
P.init($('phone')); P.reset('01');
function fit(){ const st=$('stage'); if(!st.clientWidth) return; const mob=window.innerWidth<=820;
  const W=st.clientWidth, H=st.clientHeight, dw=mob?390:414, dh=mob?844:868, pd=mob?0:32;
  const s=Math.min((W-pd)/dw,(H-pd)/dh,mob?1.5:1.05);
  const w=$('devwrap'); w.style.width=dw+'px'; w.style.height=dh+'px'; w.style.transform='translate(-50%,-50%) scale('+s+')'; }
window.addEventListener('resize',()=>{ if(!lockH) fit(); });
/* saat mengetik di prototipe, keyboard HP tidak boleh membuat layar mengecil/bergeser */
let lockH=0;
$('vTask').addEventListener('focusin',e=>{ if(!(e.target.classList.contains('ty')||e.target.closest('#mPost'))||window.innerWidth>820||lockH) return; lockH=$('vTask').offsetHeight; $('vTask').style.height=lockH+'px'; });
$('phone').addEventListener('focusout',()=>{ setTimeout(()=>{ if(document.activeElement&&document.activeElement.classList.contains('ty')) return; lockH=0; $('vTask').style.height=''; fit(); },120); });

/* ---------- 1. pembuka ---------- */
let frek='';
$('fFrek').querySelectorAll('button').forEach(b=>b.onclick=()=>{ frek=b.textContent; $('fFrek').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); });
$('fGo').onclick=()=>{ const nama=$('fNama').value.trim(); if(!nama){ toast('Isi nama atau inisialmu dulu ya'); $('fNama').focus(); return; }
  const s={id:'R'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),nama,umur:$('fUmur').value.trim(),frek,tanggal:tgl(Date.now()),start:Date.now(),end:null,layar:innerWidth+'x'+innerHeight,ua:navigator.userAgent};
  DB.sessions.push(s); DB.cur=s.id; save(); sync(s.id); renderList(); view('vList'); };

/* ---------- 2. daftar tugas ---------- */
function renderList(){ const s=sess(); if(!s) return; const rs=resOf(s.id); const n=Object.keys(rs).length;
  $('lNama').textContent=s.nama; $('lCount').textContent=n+'/'+T.length; $('lBar').style.width=(n/T.length*100)+'%';
  const next=T.findIndex(t=>!rs[t.id]);
  $('taskList').innerHTML=T.map((t,i)=>{ const r=rs[t.id]; const cls=r?'done':i===next?'next':'';
    return `<li class="${cls}"><span class="num">${r?'✓':i+1}</span><div class="tt"><b>${esc(t.title)}</b><span>${r?'Selesai · '+lama(r.ms):esc(t.scn)}</span></div><button class="btn go ${r||i!==next?'ghost':''} sm" data-t="${i}">${r?'Ulangi':'Mulai'}</button></li>`; }).join('');
  $('taskList').querySelectorAll('button[data-t]').forEach(b=>b.onclick=()=>startTask(+b.dataset.t));
  $('lFinish').disabled=n===0; $('lFinish').className='btn big'+(n===T.length?'':' ghost');
  if(next>=0) setTimeout(()=>{ const li=$('taskList').children[next]; if(li&&n>0) li.scrollIntoView({block:'center',behavior:'smooth'}); },60); }
$('lFinish').onclick=()=>{ const left=T.length-Object.keys(resOf(DB.cur)).length; if(left&&!confirm('Masih ada '+left+' tugas yang belum dikerjakan. Tetap lanjut ke penilaian akhir?')) return; renderFinal(); view('vFinal'); };

/* ---------- 3. mengerjakan tugas ---------- */
const S={task:null,t0:0,wall0:0,clicks:0,miss:0,restarts:0,path:[],visited:new Set(),taps:[],tapLog:[],timer:0,done:false,last:null};
function startTask(i){ const t=T[i];
  Object.assign(S,{task:t,t0:performance.now(),wall0:Date.now(),clicks:0,miss:0,restarts:0,path:[t.start],visited:new Set([t.start]),taps:[],tapLog:[],done:false,last:null});
  $('bNum').textContent='Tugas '+(i+1)+' dari '+T.length; $('tNum').textContent='Tugas '+(i+1)+'/'+T.length;
  $('bTitle').textContent=$('tTitle').textContent=t.title; $('bScn').textContent=$('tScn').textContent=t.scn;
  $('tDrop').classList.toggle('on',true);
  P.reset(t.start); view('vTask');
  clearInterval(S.timer); S.timer=setInterval(tick,250); tick(); }
function tick(){ if(!S.task) return; const ms=S.done&&S.last?S.last.ms:performance.now()-S.t0; $('bTime').textContent=$('tTime').textContent=mmss(ms); }
P.on=(type,info)=>{ if(!S.task||S.done) return;
  if(type==='tap'){ S.clicks++; if(!info.hit) S.miss++; S.tapLog.push(info.hit?info.name:'×'+(info.screen||'')); if(info.name) S.taps.push(info.name); $('tDrop').classList.remove('on'); }
  else if(type==='screen'){ S.path.push(info.code); S.visited.add(info.code); }
  check(); };
const st=()=>({base:P.baseCode(),stack:P.stackCodes(),visited:S.visited,taps:S.taps,v:n=>P.byName(n)});
let qc=0; function check(){ clearTimeout(qc); qc=setTimeout(()=>{ const t=S.task; if(!t||S.done||!t.goal) return; try{ if(t.goal(st())) finish(true,'Berhasil'); }catch(e){} },30); }
function finish(success,status){ if(S.done) return; S.done=true; clearInterval(S.timer);
  const ms=performance.now()-S.t0; let cek=''; try{ if(S.task.check) cek=S.task.check(st()); }catch(e){}
  S.last={success,status,ms,cek,selesai:Date.now()}; tick(); setTimeout(openPost,success?700:150); }
const restart=()=>{ if(!S.task||S.done) return; S.restarts++; P.reset(S.task.start); S.path.push('↺'+S.task.start); $('tDrop').classList.remove('on'); toast('Prototipe diulang dari awal — waktu tetap berjalan'); };
const giveUp=()=>{ if(S.task&&!S.done) finish(false,'Menyerah'); };
const claim=()=>{ if(!S.task||S.done) return; let ok=false; try{ ok=S.task.goal&&S.task.goal(st()); }catch(e){} finish(ok?true:false,ok?'Berhasil':'Merasa selesai (belum sampai tujuan)'); };
$('bRestart').onclick=$('tRestart').onclick=restart; $('bGive').onclick=$('tGive').onclick=giveUp; $('bDone').onclick=$('tDone').onclick=claim;
$('tInfo').onclick=()=>$('tDrop').classList.toggle('on'); $('tClose').onclick=()=>$('tDrop').classList.remove('on');

/* ---------- pertanyaan setelah tugas ---------- */
const A={};
function openPost(){ const t=S.task, r=S.last; Object.assign(A,{seq:0,mc:null,hb:new Set()});
  $('pHead').innerHTML=r.success?`<div class="ico">🎉</div><h2>Berhasil!</h2><p>${lama(r.ms)}</p>`
    :r.status==='Menyerah'?'<div class="ico">🙂</div><h2>Tidak apa-apa</h2><p>Ini justru membantu kami menemukan bagian yang membingungkan.</p>'
    :'<div class="ico">👍</div><h2>Oke, tercatat</h2>';
  let h='';
  h+=`<div class="q"><p>Seberapa mudah tugas tadi?</p><div class="seq" id="pSeq">${[1,2,3,4,5,6,7].map(n=>`<button data-n="${n}">${n}</button>`).join('')}</div><div class="ends"><span>Sangat sulit</span><span>Sangat mudah</span></div><textarea class="why" data-k="seqWhy" rows="1" placeholder="Kenapa angka itu? (opsional)"></textarea></div>`;
  h+=`<div class="q"><p>Ada yang menghambat? <small>(boleh lebih dari satu)</small></p><div class="chips" id="pHb">${HAMBATAN.map((o,i)=>`<button data-i="${i}">${esc(o)}</button>`).join('')}</div><textarea class="why" data-k="hbWhy" rows="1" placeholder="Ceritakan hambatannya (opsional)"></textarea></div>`;
  if(t.mc) h+=`<div class="q"><p>${esc(t.mc.q)}</p><div class="opts" id="pMc">${t.mc.o.map((o,i)=>`<button data-i="${i}">${esc(o)}</button>`).join('')}</div><textarea class="why" data-k="mcWhy" rows="1" placeholder="Kenapa? / jelaskan (opsional)"></textarea></div>`;
  (t.open||[]).forEach((o,i)=>{ h+=`<div class="q"><p>${esc(o.q)}${o.opt?' <small>(opsional)</small>':''}</p><textarea class="pOpen" data-i="${i}" rows="2" placeholder="${esc(o.ph||'Tulis singkat')}"></textarea></div>`; });
  $('pBody').innerHTML=h;
  if($('pSeq')) $('pSeq').querySelectorAll('button').forEach(b=>b.onclick=()=>{ A.seq=+b.dataset.n; $('pSeq').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); });
  $('pHb').querySelectorAll('button').forEach(b=>b.onclick=()=>{ const i=+b.dataset.i; if(A.hb.has(i)) A.hb.delete(i); else { A.hb.add(i); if(i===0) A.hb=new Set([0]); else A.hb.delete(0); }
    $('pHb').querySelectorAll('button').forEach(x=>x.classList.toggle('on',A.hb.has(+x.dataset.i))); });
  if($('pMc')) $('pMc').querySelectorAll('button').forEach(b=>b.onclick=()=>{ A.mc=+b.dataset.i; $('pMc').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); });
  const m=$('mPost'); if(m.parentNode!==$('vTask')) $('vTask').insertBefore(m,$('stage'));
  m.classList.add('side','show'); m.classList.remove('mini'); $('vTask').classList.add('posting'); m.querySelector('.msheet').scrollTop=0; fit(); }
$('pTog').onclick=()=>{ $('mPost').classList.toggle('mini'); fit(); };
$('pSave').onclick=()=>{ const t=S.task, r=S.last;
  if(!A.seq){ toast('Pilih angka 1–7 dulu ya'); return; }
  if(!A.hb.size){ toast('Pilih hambatannya, atau "Lancar" kalau tidak ada'); return; }
  if(t.mc&&A.mc==null){ toast('Pilih salah satu jawaban dulu ya'); return; }
  const op=[...$('pBody').querySelectorAll('.pOpen')]; const kosong=op.find(a=>!(t.open[+a.dataset.i].opt)&&a.value.trim().length<2);
  if(kosong){ toast('Isi jawaban singkatnya dulu ya (boleh "tidak ada")'); kosong.focus(); return; }
  const openTxt=op.map(a=>[t.open[+a.dataset.i].q,a.value.trim()]).filter(x=>x[1]).map(x=>op.length>1?'['+x[0]+'] '+x[1]:x[1]).join(' | ');
  const s=sess();
  DB.results=DB.results.filter(x=>!(x.sesi===s.id&&x.task===t.id));
  DB.results.push({id:'X'+Date.now().toString(36),sesi:s.id,nama:s.nama,tanggal:tgl(S.wall0),task:t.id,kode:t.kode,judul:t.title,success:r.success,status:r.status,ms:Math.round(r.ms),target_s:t.sec||'',clicks:S.clicks,target_klik:t.min||'',miss:S.miss,restarts:S.restarts,
    seq:A.seq||'',mc:t.mc&&A.mc!=null?t.mc.o[A.mc]:'',mcOk:t.mc&&t.mc.a>=0&&A.mc!=null?A.mc===t.mc.a:null,hambatan:[...A.hb].sort().map(i=>HAMBATAN[i]).join('; '),open:openTxt,...Object.fromEntries([...$('pBody').querySelectorAll('.why')].map(a=>[a.dataset.k,a.value.trim()])),cek:r.cek,
    jalur:S.path.join(' > '),tap:S.tapLog.join(' | '),mulai:S.wall0,selesai:r.selesai});
  save(); sync(s.id); $('mPost').classList.remove('show'); $('vTask').classList.remove('posting'); S.task=null; P.reset('01'); renderList(); view('vList'); };
window.addEventListener('beforeunload',e=>{ if(S.task&&!S.done){ e.preventDefault(); e.returnValue=''; } });

/* ---------- 4. penilaian akhir ---------- */
const F={};
const whyF=q=>q.why?`<p class="whyq">${esc(q.why.q)}${q.why.opt?' <small>(opsional)</small>':''}</p><textarea class="why" data-q="${q.id}Why" rows="1" placeholder="Tulis singkat">${esc(F[q.id+'Why']||'')}</textarea>`:'';
function renderFinal(){ const s=sess(); Object.assign(F,(s&&s.final)||{});
  $('finalQ').innerHTML=FINAL.map(q=>q.type==='sec'?`<h3 class="fsec">${esc(q.q)}</h3>`:q.type==='chips'
    ?`<div class="q"><p>${esc(q.q)}${q.multi?' <small>(boleh lebih dari satu)</small>':''}</p><div class="chips fc" data-q="${q.id}" data-m="${q.multi?1:''}">${q.o.map(o=>`<button class="${[].concat(F[q.id]||[]).includes(o)?'on':''}">${esc(o)}</button>`).join('')}</div>${whyF(q)}</div>`
    :q.type==='scale'
    ?`<div class="q"><p>${esc(q.q)}</p><div class="scale ${q.max-q.min===10?'s11':q.max-q.min===6?'s7':q.max-q.min===4?'s5':''}" data-q="${q.id}">${Array.from({length:q.max-q.min+1},(_,i)=>i+q.min).map(n=>`<button data-n="${n}" class="${F[q.id]===n?'on':''}">${n}</button>`).join('')}</div><div class="ends"><span>${esc(q.lo)}</span><span>${esc(q.hi)}</span></div>${whyF(q)}</div>`
    :`<div class="q">${q.note?`<div class="fnote">${esc(q.note)}</div>`:''}<p>${esc(q.q)}${q.opt?' <small>(opsional)</small>':''}</p><textarea data-q="${q.id}" rows="2" placeholder="${q.opt?'Tulis singkat':'Boleh singkat, boleh juga &quot;tidak ada&quot;'}">${esc(F[q.id]||'')}</textarea></div>`).join('');
  $('finalQ').querySelectorAll('.fc').forEach(c=>c.querySelectorAll('button').forEach(b=>b.onclick=()=>{ const id=c.dataset.q, v=b.textContent;
    if(c.dataset.m){ const a=[].concat(F[id]||[]); F[id]=a.includes(v)?a.filter(x=>x!==v):a.concat(v); } else F[id]=v;
    c.querySelectorAll('button').forEach(x=>x.classList.toggle('on',[].concat(F[id]||[]).includes(x.textContent))); }));
  $('finalQ').querySelectorAll('.scale').forEach(sc=>sc.querySelectorAll('button').forEach(b=>b.onclick=()=>{ F[sc.dataset.q]=+b.dataset.n; sc.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); })); }
$('fSave').onclick=()=>{ $('finalQ').querySelectorAll('textarea').forEach(a=>F[a.dataset.q]=a.value.trim());
  const miss=FINAL.filter(q=>q.id&&!q.opt&&(q.type==='text'?String(F[q.id]||'').length<2:(F[q.id]==null||(Array.isArray(F[q.id])&&!F[q.id].length))));
  FINAL.forEach(q=>{ if(q.why&&!q.why.opt&&String(F[q.id+'Why']||'').length<2) miss.push({id:q.id+'Why'}); });
  if(miss.length){ toast('Masih ada '+miss.length+' pertanyaan yang belum dijawab'); const el=$('finalQ').querySelector(`[data-q="${miss[0].id}"]`); if(el){ el.scrollIntoView({block:'center',behavior:'smooth'}); if(el.tagName==='TEXTAREA') el.focus({preventScroll:true}); } return; }
  const s=sess(); s.final=Object.assign({},F); s.end=Date.now(); s.durasi_detik=Math.round((s.end-s.start)/1000); save(); view('vThanks'); renderThanks(); };

/* ---------- 5. terima kasih & kirim ---------- */
const b64=u8=>{ let s=''; for(let i=0;i<u8.length;i+=8192) s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192)); return btoa(s); };
const unb64=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
async function enc(obj){ const json=JSON.stringify(obj);
  if(window.CompressionStream){ try{ const st=new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw')); return 'BB2z.'+b64(new Uint8Array(await new Response(st).arrayBuffer())); }catch(e){} }
  return 'BB2.'+b64(new TextEncoder().encode(json)); }
async function dec(code){ const [pre,data]=code.split('.'); const u8=unb64(data);
  if(pre==='BB2z'){ const st=new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return JSON.parse(await new Response(st).text()); }
  return JSON.parse(new TextDecoder().decode(u8)); }
const lastId=()=>DB.cur||(DB.sessions[DB.sessions.length-1]||{}).id;
const payload=()=>{ const s=DB.sessions.find(x=>x.id===lastId()); return {s,r:DB.results.filter(r=>r.sesi===s.id)}; };
async function renderThanks(){ const {s,r}=payload(); const ok=r.filter(x=>x.success).length;
  $('thxSum').textContent='Kamu mengerjakan '+r.length+' tugas ('+ok+' berhasil) dalam '+lama(s.end-s.start)+'.';
  const m=$('syncMsg'); m.className='sync'; m.textContent='Mengirim hasil…'; $('sShare').style.display=$('sBackup').style.display='none';
  const sent=await sync(s.id);
  if(sent){ m.className='sync ok'; m.textContent='✓ Hasilmu sudah terkirim ke tim. Halaman ini boleh ditutup.'; }
  else { m.className='sync no'; m.textContent='Hasil belum terkirim. Cek internet, lalu tekan Kirim ulang.'; $('sShare').style.display=''; $('sBackup').style.display=''; } }
async function shareText(){ const {s}=payload(); return 'Hasil uji BoulderBuds — '+s.nama+'\n\n'+await enc(payload()); }
$('sShare').onclick=()=>renderThanks();
$('sCopy').onclick=async()=>{ try{ await navigator.clipboard.writeText(await shareText()); toast('Hasil disalin — tempel & kirim ke tim kami'); }catch(e){ toast('Tidak bisa menyalin, coba "Unduh file"'); } };
function dlFile(){ const {s}=payload(); dl('BoulderBuds_hasil_'+s.nama.replace(/\W+/g,'_')+'.json',JSON.stringify(payload()),'application/json'); toast('File hasil terunduh — kirim ke tim kami'); }
$('sFile').onclick=dlFile;
$('sNew').onclick=()=>{ DB.cur=null; save(); $('fNama').value=''; $('fUmur').value=''; frek=''; $('fFrek').querySelectorAll('button').forEach(x=>x.classList.remove('on')); P.reset('01'); view('vHome'); };

/* ---------- panel tim peneliti ---------- */
const yn=b=>b===true?'Ya':b===false?'Tidak':'';
const TCOLS=[['tanggal','Tanggal'],['nama','Responden'],['kode','Kode'],['judul','Tugas'],['status','Status'],['berhasil','Berhasil'],['detik','Waktu (dtk)'],['target_s','Target (dtk)'],['clicks','Klik'],['target_klik','Target klik'],['miss','Klik meleset'],['restarts','Ulang'],['seq','SEQ (1-7)'],['seqWhy','Alasan SEQ'],['mc','Jawaban pilihan'],['mcWhy','Alasan jawaban pilihan'],['mcBenar','Jawaban benar'],['hambatan','Hambatan'],['hbWhy','Cerita hambatan'],['open','Jawaban terbuka'],['cek','Cek otomatis'],['jam_mulai','Jam mulai'],['jam_selesai','Jam selesai'],['jalur','Jalur layar'],['tap','Urutan tap'],['sesi','ID responden']];
const SCOLS=[['id','ID responden'],['tanggal','Tanggal'],['nama','Responden'],['umur','Umur'],['frek','Frekuensi manjat'],['layar','Layar'],['jam_mulai','Jam mulai'],['jam_selesai','Jam selesai'],['durasi','Durasi sesi'],['n','Tugas dikerjakan'],['ok','Berhasil'],['pct','% berhasil'],['seqAvg','SEQ rata-rata'],['totTask','Total waktu tugas'],['mingguan','Mau isi tiap minggu (1-5)'],['mingguanWhy','Alasan (isi tiap minggu)'],['cepat','Lebih cepat'],['cepatWhy','Alasan lebih cepat'],['jelas','Lebih jelas siapa ikut'],['jelasWhy','Alasan lebih jelas'],['pakai','Akan dipakai bareng teman'],['pakaiWhy','Alasan dipakai'],['syaratTeman','Syarat teman mau pakai'],['bayar','Fitur layak bayar'],['suka','Paling disukai'],['bingung','Paling bikin bingung/kesal'],['ubah','Satu hal diubah'],['kurang','Diharapkan tapi tidak ada'],['kalimat','Satu kalimat ke teman'],['value','Berharga (1-10)'],['valueWhy','Alasan berharga'],['ease','Mudah (1-10)'],['easeWhy','Alasan mudah'],['nps','Rekomendasi (0-10)'],['npsWhy','Alasan rekomendasi']].concat(CHECKLIST.map((c,i)=>[c.id,'K'+(i+1)+' '+c.t]));
const tRow=r=>Object.assign({},r,{berhasil:yn(r.success),detik:dtk(r.ms),mcBenar:yn(r.mcOk),jam_mulai:jam(r.mulai),jam_selesai:jam(r.selesai)});
function sRow(s){ const m=resOf(s.id); const rs=Object.values(m); const seqs=rs.filter(r=>r.seq).map(r=>+r.seq); const ok=rs.filter(r=>r.success).length;
  const ck={}; CHECKLIST.forEach(c=>{ const v=c.f(m); ck[c.id]=v?'Y':(v===false||v===null||v===undefined)&&Object.keys(m).length?'N':''; });
  const f=s.final||{};
  return Object.assign({},s,f,ck,{jam_mulai:jam(s.start),jam_selesai:s.end?jam(s.end):'(belum selesai)',durasi:s.end?mmss(s.end-s.start):'',n:Object.keys(m).length,ok,pct:rs.length?Math.round(ok/rs.length*100)+'%':'',seqAvg:seqs.length?(seqs.reduce((a,b)=>a+b,0)/seqs.length).toFixed(2):'',totTask:mmss(rs.reduce((a,r)=>a+r.ms,0))}); }
function csv(rows,cols,sep){ const q=v=>{ v=String(v==null?'':v); return /[";,\n\t]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }; return [cols.map(c=>q(c[1])).join(sep)].concat(rows.map(r=>cols.map(c=>q(r[c[0]])).join(sep))).join('\n'); }
function dl(name,text,type){ const b=new Blob([text],{type:type||'text/csv;charset=utf-8'}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); }
const stamp=()=>{ const d=new Date(); return tgl(d)+'_'+pad(d.getHours())+pad(d.getMinutes()); };
$('dlTasks').onclick=()=>dl('BoulderBuds_W3_hasil-tugas_'+stamp()+'.csv','﻿'+csv(DB.results.map(tRow),TCOLS,';'));
$('dlSess').onclick=()=>dl('BoulderBuds_W3_responden_'+stamp()+'.csv','﻿'+csv(DB.sessions.map(sRow),SCOLS,';'));
$('cpTsv').onclick=async()=>{ try{ await navigator.clipboard.writeText(csv(DB.results.map(tRow),TCOLS,'\t')); toast('Tabel tugas disalin — tempel di Google Sheets'); }catch(e){ toast('Browser menolak akses clipboard'); } };
$('dlJson').onclick=()=>dl('BoulderBuds_W3_cadangan_'+stamp()+'.json',JSON.stringify({sessions:DB.sessions,results:DB.results}),'application/json');
$('clrAll').onclick=()=>{ if(!confirm('Hapus SEMUA data responden di browser ini? Unduh CSV/cadangan dulu kalau masih perlu. Tidak bisa dibatalkan.')) return; DB={sessions:[],results:[],cur:null}; save(); openRes(); };
function merge(d){ let n=0; const sid=new Set(DB.sessions.map(s=>s.id)), rid=new Set(DB.results.map(r=>r.id));
  const ss=d.s?[d.s]:(d.sessions||[]), rr=d.r||d.results||[];
  ss.forEach(s=>{ if(s&&!sid.has(s.id)){ DB.sessions.push(s); n++; } }); rr.forEach(r=>{ if(!rid.has(r.id)){ DB.results.push(r); } }); return n; }
$('impGo').onclick=async()=>{ const codes=$('impTxt').value.match(/BB2z?\.[A-Za-z0-9+/=]+/g)||[]; let n=0, bad=0;
  for(const c of codes){ try{ n+=merge(await dec(c)); }catch(e){ bad++; } }
  save(); $('impTxt').value=''; openRes(); toast(n+' responden diimpor'+(bad?' · '+bad+' teks rusak':'')); };
$('impFile').onchange=async e=>{ let n=0; for(const f of e.target.files){ try{ n+=merge(JSON.parse(await f.text())); }catch(x){} } save(); e.target.value=''; openRes(); toast(n+' responden diimpor'); };
$('resClose').onclick=()=>$('mRes').classList.remove('show');
document.querySelectorAll('[data-res]').forEach(b=>b.onclick=openRes);
function openRes(){
  const per=T.map(t=>{ const rs=DB.sessions.map(s=>resOf(s.id)[t.id]).filter(Boolean); const ok=rs.filter(r=>r.success).length;
    const tm=rs.filter(r=>r.success).map(r=>r.ms).sort((a,b)=>a-b); const med=tm.length?tm[Math.floor((tm.length-1)/2)]:null; const seqs=rs.filter(r=>r.seq).map(r=>+r.seq); const mcs=rs.filter(r=>r.mcOk!=null);
    return `<tr><td>${t.kode}</td><td>${esc(t.title)}</td><td>${rs.length}</td><td>${rs.length?Math.round(ok/rs.length*100)+'%':'–'}</td><td>${med!=null?dtk(med)+' dtk':'–'}${t.sec?` <span style="color:var(--ink3)">/ ${t.sec}</span>`:''}</td><td>${rs.length?(rs.reduce((a,r)=>a+r.clicks,0)/rs.length).toFixed(1):'–'}${t.min?` <span style="color:var(--ink3)">/ ${t.min}</span>`:''}</td><td>${seqs.length?(seqs.reduce((a,b)=>a+b,0)/seqs.length).toFixed(1):'–'}</td><td>${mcs.length?Math.round(mcs.filter(r=>r.mcOk).length/mcs.length*100)+'%':'–'}</td></tr>`; }).join('');
  const ses=DB.sessions.slice().reverse().map(sRow).map(s=>`<tr><td>${esc(s.nama)}</td><td>${s.tanggal}</td><td>${s.jam_mulai}–${s.jam_selesai}</td><td>${s.durasi||'–'}</td><td>${s.n}/${T.length}</td><td>${s.pct||'–'}</td><td>${s.seqAvg||'–'}</td><td>${s.value??'–'} / ${s.ease??'–'} / ${s.nps??'–'}</td><td>${esc(s.ubah||'')}</td></tr>`).join('');
  const all=DB.results.slice().reverse().map(tRow).map(r=>`<tr><td>${esc(r.nama)}</td><td>${r.kode}</td><td><span class="pill ${r.success?'ok':r.success===false?'no':''}">${esc(r.status)}</span></td><td>${r.detik}</td><td>${r.clicks}</td><td>${r.miss}</td><td>${r.seq||'–'}</td><td>${esc(r.mc)}${r.mcOk===false?' <span class="pill no">salah</span>':''}</td><td>${esc([r.hambatan,r.open].filter(Boolean).join(' · '))}</td><td>${esc(r.cek)}</td><td>${r.jam_mulai}</td></tr>`).join('');
  $('resBody').innerHTML=`<h3>Rekap per tugas</h3><div class="tblwrap"><table class="res"><thead><tr><th>Kode</th><th>Tugas</th><th>n</th><th>Berhasil</th><th>Median waktu / target</th><th>Rata klik / target</th><th>SEQ</th><th>Jawaban benar</th></tr></thead><tbody>${per}</tbody></table></div>
   <h3>Responden (${DB.sessions.length})</h3><div class="tblwrap"><table class="res"><thead><tr><th>Nama</th><th>Tanggal</th><th>Jam</th><th>Durasi</th><th>Tugas</th><th>Berhasil</th><th>SEQ</th><th>Berharga / Mudah / Rek.</th><th>Bingung / ubah</th></tr></thead><tbody>${ses||'<tr><td colspan="9">Belum ada data.</td></tr>'}</tbody></table></div>
   <h3>Semua hasil tugas (${DB.results.length})</h3><div class="tblwrap"><table class="res"><thead><tr><th>Nama</th><th>Kode</th><th>Status</th><th>Dtk</th><th>Klik</th><th>Meleset</th><th>SEQ</th><th>Pilihan</th><th>Hambatan / komentar</th><th>Cek</th><th>Mulai</th></tr></thead><tbody>${all||'<tr><td colspan="11">Belum ada data.</td></tr>'}</tbody></table></div>`;
  $('mRes').classList.add('show'); }

/* ---------- kirim otomatis ke Google Sheets ---------- */
const lab=(o,cols)=>{ const x={}; cols.forEach(c=>{ const v=o[c[0]]; x[c[1]]=v==null?'':v; }); return x; };
let syncQ=Promise.resolve();
function sync(sid){ const p=syncQ.then(()=>sync1(sid)); syncQ=p.catch(()=>{}); return p; }
async function sync1(sid){ if(!/^https:/.test(SHEET_URL)) return false; if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return true; const s=DB.sessions.find(x=>x.id===sid); if(!s) return false;
  DB.pending=(DB.pending||[]).filter(x=>x!==sid).concat(sid); save();
  const items=[{sheet:'Responden W3',row:lab(sRow(s),SCOLS)}].concat(DB.results.filter(r=>r.sesi===sid).map(r=>({sheet:'Tugas W3',row:lab(tRow(r),TCOLS)})));
  const body=JSON.stringify({k:'bb14',items});
  try{ await fetch(SHEET_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body,keepalive:body.length<60000});
    DB.pending=(DB.pending||[]).filter(x=>x!==sid); save(); return true; }catch(e){ return false; } }
(DB.pending||[]).slice().forEach(id=>sync(id));

/* ---------- mulai ---------- */
const s0=sess();
/* selalu mulai dari layar nama: perangkat bisa dipakai bergantian, jadi responden baru tidak boleh "mewarisi" nama orang sebelumnya */
if(s0&&!s0.end){ const n=DB.results.filter(r=>r.sesi===s0.id).map(r=>r.task).filter((v,i,a)=>a.indexOf(v)===i).length;
  $('rNama').textContent=$('rNama2').textContent=s0.nama; $('rProg').textContent=n+'/'+T.length; $('fResume').style.display='';
  $('rGo').onclick=()=>{ renderList(); view('vList'); };
  $('rNew').onclick=()=>{ $('fResume').style.display='none'; DB.cur=null; save(); $('fNama').focus(); };
  view('vHome'); }
else if(s0&&s0.end&&(DB.pending||[]).includes(s0.id)){ renderThanks(); view('vThanks'); }
else { DB.cur=null; save(); view('vHome'); }
})();
