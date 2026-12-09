/* BoulderBuds usability test harness — Wave 2 */
(function(){
const P=window.PROTO, T=window.TASKS, $=id=>document.getElementById(id);
const KEY='bb_usab_w2_v1', PEW=['Alexius','Annisa','Derriel','Elliot'];
let DB={sessions:[],results:[],active:null};
try{ Object.assign(DB,JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){}
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(DB)); }catch(e){ toast('Gagal menyimpan ke browser'); } };
const S={sess:DB.sessions.find(s=>s.id===DB.active&&!s.end)||null,task:null,t0:0,wall0:0,clicks:0,miss:0,path:[],visited:new Set(),taps:[],tapLog:[],timer:null,last:null,pending:null,done:false,seq:0};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const mmss=ms=>{ const s=Math.floor(ms/1000); return pad(Math.floor(s/60))+':'+pad(s%60); };
const jam=t=>{ const d=new Date(t); return pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds()); };
const tgl=t=>{ const d=new Date(t); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); };
const sec1=ms=>Math.round(ms/100)/10;
function toast(m){ const t=$('toast'); t.textContent=m; t.classList.add('show'); clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove('show'),2600); }
function show(id,on){ $(id).classList.toggle('show',on!==false); }
const sessResults=()=>S.sess?DB.results.filter(r=>r.sesi===S.sess.id):[];
const latestBy=rs=>{ const m={}; rs.forEach(r=>{ m[r.task]=r; }); return m; };

/* ---------- phone ---------- */
P.init($('phone')); P.reset('01');
function fit(){ const st=$('stage'), mob=window.innerWidth<=820, bar=getComputedStyle($('mobbar')).display!=='none'; const top=bar?46:0;
  const W=st.clientWidth, H=st.clientHeight-top; const dw=mob?390:414, dh=mob?844:868, pd=mob?0:28;
  let s=Math.min((W-pd)/dw,(H-pd)/dh); s=Math.min(s,mob?1.6:1.1);
  const w=$('devwrap'); w.style.width=dw+'px'; w.style.height=dh+'px'; w.style.top=(top+H/2)+'px'; w.style.transform='translate(-50%,-50%) scale('+s+')'; }
window.addEventListener('resize',fit); fit(); setTimeout(fit,300);

/* ---------- session ---------- */
function renderSess(){ const b=$('sessBox');
  if(!S.sess){ b.innerHTML=`<h3 style="font-size:15px">Data responden</h3>
    <label class="lbl">Inisial responden *</label><input id="fIni" placeholder="mis. RA">
    <div class="row" style="margin-top:0"><div style="flex:1"><label class="lbl">Umur</label><input id="fUmur" inputmode="numeric"></div><div style="flex:2"><label class="lbl">Kampus / pekerjaan</label><input id="fKampus"></div></div>
    <label class="lbl">Frekuensi manjat / bulan</label><input id="fFrek" placeholder="mis. 4x">
    <label class="lbl">Pewawancara</label><select id="fPew">${PEW.map(p=>`<option>${p}</option>`).join('')}</select>
    <label class="lbl">Perangkat responden</label><input id="fDev" placeholder="mis. iPhone 13 / laptop">
    <label class="tg"><input type="checkbox" id="fIzin"> Setuju direkam</label>
    <div class="row"><button class="btn" id="fStart">Mulai sesi</button></div>`;
    const last=DB.sessions[DB.sessions.length-1]; if(last) $('fPew').value=last.pewawancara;
    $('fStart').onclick=()=>{ const ini=$('fIni').value.trim(); if(!ini){ toast('Isi inisial responden dulu'); $('fIni').focus(); return; }
      S.sess={id:'S'+Date.now().toString(36),inisial:ini,umur:$('fUmur').value.trim(),kampus:$('fKampus').value.trim(),frek:$('fFrek').value.trim(),pewawancara:$('fPew').value,perangkat:$('fDev').value.trim(),izin:$('fIzin').checked?'Ya':'Tidak',wave:2,tanggal:tgl(Date.now()),start:Date.now(),end:null,ua:navigator.userAgent};
      DB.sessions.push(S.sess); DB.active=S.sess.id; save(); P.reset('01'); renderAll(); toast('Sesi dimulai '+jam(S.sess.start)); };
    return; }
  const rs=latestBy(sessResults()); const n=Object.keys(rs).length;
  b.innerHTML=`<div class="sessinfo"><p class="eyebrow" style="margin:0 0 4px">Sesi aktif · Wave 2</p><b>${esc(S.sess.inisial)}</b> <span style="color:var(--ink3);font-size:12.5px">· pewawancara ${esc(S.sess.pewawancara)}</span>
    <p>${S.sess.tanggal} · mulai ${jam(S.sess.start)} · berjalan <b id="sessRun">${mmss(Date.now()-S.sess.start)}</b></p><p>Tugas tercatat: ${n} dari ${T.length}</p></div>
    <div class="row"><button class="btn navy sm" id="sEnd">Selesaikan sesi</button><button class="btn ghost sm" id="sAbort">Batalkan</button></div>`;
  $('sEnd').onclick=openEnd;
  $('sAbort').onclick=()=>{ if(S.task){ toast('Hentikan tugas yang berjalan dulu'); return; } if(!confirm('Batalkan sesi ini? Hasil tugas yang sudah tercatat tetap disimpan, tapi sesi ditandai dibatalkan.')) return; S.sess.end=Date.now(); S.sess.batal=true; S.sess.durasi_detik=Math.round((S.sess.end-S.sess.start)/1000); DB.active=null; S.sess=null; save(); renderAll(); };
}
setInterval(()=>{ const e=$('sessRun'); if(e&&S.sess) e.textContent=mmss(Date.now()-S.sess.start); },1000);

/* ---------- tasks list ---------- */
function renderTasks(){ const rs=latestBy(sessResults());
  $('taskList').innerHTML=T.map((t,i)=>{ const r=rs[t.id]; const cls=S.task===t?'cur':r?(r.success===false?'fail':'ok'):''; const res=r?(r.success===false?'✕ '+r.status:'✓ '+sec1(r.ms)+' dtk'+(r.seq?' · SEQ '+r.seq:'')):'';
    const tg=t.five?'Tes 5 detik':'Target ≤ '+t.min+' klik · '+t.sec+' dtk';
    return `<li class="${cls}"><span class="num">${i}</span><div class="tt"><b>${esc(t.title)}</b><span>${t.kode} · ${tg}</span>${res?`<div class="res">${esc(res)}</div>`:''}</div><button class="btn ghost sm" data-t="${i}">${r?'ulang':'mulai'}</button></li>`; }).join('');
  $('taskList').querySelectorAll('button[data-t]').forEach(b=>b.onclick=()=>openScn(+b.dataset.t)); }

function openScn(i){ if(!S.sess){ toast('Isi data responden lalu tekan "Mulai sesi" dulu'); const f=$('fIni'); if(f) f.focus(); openPanel(true); return; }
  if(S.task){ toast('Selesaikan atau hentikan tugas yang sedang berjalan dulu'); return; }
  const t=T[i]; S.pending=i; $('scnN').textContent='Tugas '+i+' dari '+(T.length-1)+' · '+t.kode; $('scnT').textContent=t.title; $('scnB').textContent=t.scn;
  $('scnBench').textContent=t.five?'Layar Beranda tampil 5 detik, lalu ditutup otomatis.':`Benchmark: maksimal ${t.min} klik, selesai dalam ${t.sec} detik, tanpa bantuan.`;
  openPanel(false); show('mScn'); }
$('scnCancel').onclick=()=>show('mScn',false);
$('scnGo').onclick=()=>{ show('mScn',false); startTask(T[S.pending]); };

function startTask(t){ $('cover').classList.remove('on'); P.reset(t.start,t.preset); P.setHot($('optHot').checked);
  Object.assign(S,{task:t,t0:performance.now(),wall0:Date.now(),clicks:0,miss:0,path:[t.start],visited:new Set([t.start]),taps:[],tapLog:[],done:false,last:null});
  clearInterval(S.timer); S.timer=setInterval(hud,250); renderTasks(); hud();
  if(t.five){ let n=5; const chip=document.createElement('div'); chip.className='five'; chip.textContent=n; $('devwrap').querySelector('.device').appendChild(chip);
    const iv=setInterval(()=>{ n--; chip.textContent=n; if(n<=0){ clearInterval(iv); chip.remove(); $('cover').innerHTML='Layar ditutup.<br>Ceritakan apa yang kamu ingat.'; $('cover').classList.add('on'); finish(null,'Tes 5 detik'); } },1000); } }

P.on=(type,info)=>{
  if(type==='tap'){ if(S.task&&!S.done&&!S.task.five){ S.clicks++; if(!info.hit) S.miss++; S.tapLog.push(info.hit?info.name:'× '+(info.screen||'')); if(info.name) S.taps.push(info.name); hud(); queueCheck(); } }
  else if(type==='screen'){ if(S.task&&!S.done){ S.path.push(info.code); S.visited.add(info.code); queueCheck(); } }
  else if(S.task&&!S.done) queueCheck(); };
function st(){ return {base:P.baseCode(),stack:P.stackCodes(),visited:S.visited,taps:S.taps,v:n=>P.byName(n)}; }
let qc=0; function queueCheck(){ clearTimeout(qc); qc=setTimeout(()=>{ const t=S.task; if(!t||S.done||!t.goal) return; try{ if(t.goal(st())) finish(true,'Berhasil'); }catch(e){ console.warn(e); } },30); }

function finish(success,status){ if(S.done) return; S.done=true; const ms=S.task.five?5000:performance.now()-S.t0; clearInterval(S.timer);
  let cek=''; try{ if(S.task.check) cek=S.task.check(st()); }catch(e){}
  S.last={task:S.task,success,status,ms,clicks:S.clicks,miss:S.miss,path:S.path.slice(),taps:S.tapLog.slice(),cek,mulai:S.wall0,selesai:Date.now()};
  hud(); setTimeout(openPost,success?900:100); }

/* ---------- post-task ---------- */
function openPost(){ const r=S.last, t=r.task; S.seq=0;
  $('postN').textContent='Tugas '+T.indexOf(t)+' · '+t.kode+' · '+(r.success===null?'selesai':r.success?'berhasil':'dihentikan');
  $('postT').textContent=t.title;
  const pills=[]; if(!t.five){ const okT=r.ms<=t.sec*1000, okK=r.clicks<=t.min;
    pills.push(`<span class="pill ${r.success?'ok':'no'}">${esc(r.status)}</span>`,`<span class="pill ${okT?'ok':'warn'}">Waktu ${sec1(r.ms)} dtk / target ${t.sec}</span>`,`<span class="pill ${okK?'ok':'warn'}">Klik ${r.clicks} / target ≤ ${t.min}</span>`,`<span class="pill ${r.miss<=2?'':'warn'}">Meleset ${r.miss}</span>`); }
  else pills.push('<span class="pill">Tes 5 detik</span>');
  $('postM').innerHTML=pills.join(''); $('postCheck').textContent=r.cek||''; $('postHelp').checked=false; $('postNote').value=''; $('postSev').value='';
  $('seqWrap').style.display=t.five?'none':''; $('postHelp').parentElement.style.display=t.five?'none':'';
  $('seqBtns').innerHTML=[1,2,3,4,5,6,7].map(n=>`<button data-n="${n}">${n}</button>`).join('');
  $('seqBtns').querySelectorAll('button').forEach(b=>b.onclick=()=>{ S.seq=+b.dataset.n; $('seqBtns').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); });
  $('postQ').innerHTML=t.q.map(q=>`<li>${esc(q)}</li>`).join('');
  show('mPost'); }
$('postSave').onclick=()=>{ const r=S.last, t=r.task; if(!t.five&&!S.seq){ toast('Pilih nilai kemudahan 1–7 dulu'); return; }
  const assisted=$('postHelp').checked;
  DB.results.push({id:'R'+Date.now().toString(36),sesi:S.sess.id,peserta:S.sess.inisial,pewawancara:S.sess.pewawancara,wave:2,tanggal:tgl(r.mulai),
    task:t.id,kode:t.kode,judul:t.title,success:r.success,status:r.status,assisted,tanpa_bantuan:r.success===true&&!assisted,ms:Math.round(r.ms),target_s:t.sec||'',clicks:r.clicks,target_klik:t.min||'',miss:r.miss,
    seq:S.seq||'',sev:$('postSev').value,note:$('postNote').value.trim(),cek:r.cek,jalur:r.path.join(' > '),tap:r.taps.join(' | '),mulai:r.mulai,selesai:r.selesai});
  save(); show('mPost',false); $('cover').classList.remove('on'); S.task=null; S.last=null; renderAll(); toast('Hasil tugas tersimpan'); };

/* ---------- HUD ---------- */
function hud(){ const h=$('hud'), t=S.task; h.classList.toggle('active',!!t&&!S.done);
  if(!t){ h.innerHTML=`<p class="eyebrow" style="margin:0">Status</p><b>Pilih tugas untuk mulai</b><p class="bench">Prototipe bisa dijelajahi bebas sebelum tugas dimulai. Tekan “mulai” pada salah satu tugas di kiri.</p>`; $('mobHud').innerHTML=S.sess?'<span style="color:var(--ink3)">Sesi '+esc(S.sess.inisial)+'</span>':''; return; }
  const ms=S.done&&S.last?S.last.ms:performance.now()-S.t0; const over=!t.five&&ms>t.sec*1000;
  h.innerHTML=`<p class="eyebrow" style="margin:0">Tugas ${T.indexOf(t)} · ${t.kode}</p><b>${esc(t.title)}</b><div class="scnmini">${esc(t.scn)}</div>
    <div class="big ${over?'over':''}">${mmss(ms)}</div>
    ${t.five?'':`<div class="meta"><div><b>${S.clicks}</b><span>klik (target ≤ ${t.min})</span></div><div><b>${S.miss}</b><span>klik meleset</span></div></div><p class="bench">Target ${t.sec} dtk · layar sekarang: <b>${esc(P.cur()||'')}</b></p>`}
    ${S.done?'<p class="bench">Tugas selesai — isi penilaian.</p>':`<div class="row wrap"><button class="btn danger sm" id="hGive">Menyerah</button><button class="btn ghost sm" id="hRe">Ulangi dari awal</button>${t.five?'':'<button class="btn ghost sm" id="hOk">Tandai berhasil</button>'}</div>`}`;
  if(!S.done){ $('hGive').onclick=giveUp; $('hRe').onclick=restart; if($('hOk')) $('hOk').onclick=()=>finish(true,'Ditandai berhasil'); }
  $('mobHud').innerHTML=S.done?'':`<span class="${over?'over':''}" style="${over?'color:var(--red)':''}">⏱ ${mmss(ms)}</span><span>${t.five?'':S.clicks+' klik'}</span>${t.five?'':'<button class="btn danger sm" id="mGive">Menyerah</button>'}`;
  if($('mGive')) $('mGive').onclick=giveUp; }
function giveUp(){ if(!S.task||S.done) return; finish(false,'Menyerah'); }
function restart(){ if(!S.task) return; const t=S.task; S.task=null; clearInterval(S.timer); startTask(t); }

/* ---------- summary ---------- */
function renderSum(){ const rs=Object.values(latestBy(sessResults())).filter(r=>r.task!=='t0');
  const ok=rs.filter(r=>r.tanpa_bantuan).length, seqs=rs.filter(r=>r.seq).map(r=>+r.seq);
  $('sumBox').innerHTML=`<div class="sum"><h3>Ringkasan sesi ini</h3>${S.sess?`<div class="stats"><div><b>${rs.length}</b><span>tugas</span></div><div><b>${rs.length?Math.round(ok/rs.length*100):0}%</b><span>berhasil tanpa bantuan</span></div><div><b>${seqs.length?(seqs.reduce((a,b)=>a+b,0)/seqs.length).toFixed(1):'–'}</b><span>SEQ rata-rata</span></div></div><p class="bench" style="margin-top:8px">Total waktu tugas: ${mmss(rs.reduce((a,r)=>a+r.ms,0))}. Buka “Lihat hasil” untuk tabel lengkap dan ekspor.</p>`:'<p class="bench">Belum ada sesi aktif. Total tersimpan: '+DB.sessions.filter(s=>s.end&&!s.batal).length+' sesi, '+DB.results.length+' hasil tugas.</p>'}</div>`; }

/* ---------- closing ---------- */
const END={};
function openEnd(){ if(S.task){ toast('Selesaikan tugas yang sedang berjalan dulu'); return; }
  Object.assign(END,{value:S.sess.value||0,ease:S.sess.ease||0,nps:S.sess.nps==null?-1:S.sess.nps});
  $('endQ').innerHTML=CLOSING.map(c=>`<div class="endq"><b>${esc(c.judul)}</b><ul>${c.q.map(q=>`<li>${esc(q)}</li>`).join('')}</ul><textarea rows="3" data-c="${c.id}" placeholder="Jawaban / kutipan…">${esc((S.sess.closing||{})[c.id]||'')}</textarea></div>`).join('');
  document.querySelectorAll('#mEnd .score').forEach(sc=>{ const k=sc.dataset.k, lo=sc.dataset.min?0:1; const box=sc.querySelector('.nums'); box.className='nums'+(lo?' n10':'');
    box.innerHTML=Array.from({length:11-lo},(_,i)=>i+lo).map(n=>`<button data-n="${n}" class="${END[k]===n?'on':''}">${n}</button>`).join('');
    box.querySelectorAll('button').forEach(b=>b.onclick=()=>{ END[k]=+b.dataset.n; box.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); }); });
  $('endWhy').value=S.sess.alasan||''; $('endOne').value=S.sess.satuHal||'';
  const rs=latestBy(sessResults()); const ck=S.sess.ck||{};
  $('endCk').innerHTML=CHECKLIST.map(c=>{ let v=ck[c.id]; if(v==null&&c.auto){ const tid=(c.auto.toString().match(/r\.(t\d+)/)||[])[1]; if(tid&&rs[tid]) v=c.auto(rs)?'Y':'N'; } return `<div class="ckrow" data-k="${c.id}"><span>${esc(c.t)}</span><div class="yn"><button class="y ${v==='Y'?'on':''}">Y</button><button class="n ${v==='N'?'on':''}">N</button></div></div>`; }).join('');
  $('endCk').querySelectorAll('.ckrow').forEach(row=>row.querySelectorAll('button').forEach(b=>b.onclick=()=>{ row.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b&&!b.classList.contains('on')?true:false)); }));
  show('mEnd'); }
$('endCancel').onclick=()=>show('mEnd',false);
$('endSave').onclick=()=>{ if(!END.value||!END.ease||END.nps<0){ if(!confirm('Skor Value/Ease/Rekomendasi belum lengkap. Tetap simpan?')) return; }
  const s=S.sess; s.closing={}; document.querySelectorAll('#endQ textarea').forEach(a=>s.closing[a.dataset.c]=a.value.trim());
  s.value=END.value||''; s.ease=END.ease||''; s.nps=END.nps>=0?END.nps:''; s.alasan=$('endWhy').value.trim(); s.satuHal=$('endOne').value.trim();
  s.ck={}; $('endCk').querySelectorAll('.ckrow').forEach(row=>{ const on=row.querySelector('button.on'); s.ck[row.dataset.k]=on?on.textContent:''; });
  s.end=Date.now(); s.durasi_detik=Math.round((s.end-s.start)/1000); DB.active=null; save(); S.sess=null; show('mEnd',false); P.reset('01'); renderAll(); toast('Sesi tersimpan ('+mmss(s.durasi_detik*1000)+')'); openRes(); };

/* ---------- results & export ---------- */
const TCOLS=[['tanggal','Tanggal'],['peserta','Peserta'],['pewawancara','Pewawancara'],['kode','Kode'],['judul','Tugas'],['status','Status'],['tanpa_bantuan','Berhasil tanpa bantuan'],['assisted','Dibantu'],['detik','Waktu (dtk)'],['target_s','Target (dtk)'],['clicks','Klik'],['target_klik','Target klik'],['miss','Klik meleset'],['seq','SEQ (1-7)'],['sev','Keparahan'],['cek','Cek jawaban'],['note','Catatan'],['jam_mulai','Jam mulai'],['jam_selesai','Jam selesai'],['jalur','Jalur layar'],['tap','Urutan tap'],['sesi','ID sesi']];
const SCOLS=[['id','ID sesi'],['tanggal','Tanggal'],['inisial','Peserta'],['umur','Umur'],['kampus','Kampus/pekerjaan'],['frek','Frekuensi manjat'],['pewawancara','Pewawancara'],['perangkat','Perangkat'],['izin','Izin rekam'],['jam_mulai','Jam mulai'],['jam_selesai','Jam selesai'],['durasi','Durasi sesi (mnt:dtk)'],['n_tugas','Jumlah tugas'],['berhasil_pct','% berhasil tanpa bantuan'],['seq_avg','SEQ rata-rata'],['value','Value (1-10)'],['ease','Ease (1-10)'],['nps','Rekomendasi (0-10)'],['alasan','Alasan skor'],['satuHal','Satu hal yang diubah'],['c42','C4.2 Verifikasi perubahan'],['c43','C4.3 Perbandingan'],['c44','C4.4 Harapan fitur'],['cD','D. Penutup']].concat(CHECKLIST.map((c,i)=>[c.id,'K'+(i+1)+' '+c.t]));
const yn=b=>b===true?'Ya':b===false?'Tidak':'';
function tRow(r){ return Object.assign({},r,{detik:sec1(r.ms),assisted:yn(r.assisted),tanpa_bantuan:r.success===null?'':yn(r.tanpa_bantuan),jam_mulai:jam(r.mulai),jam_selesai:jam(r.selesai)}); }
function sRow(s){ const rs=Object.values(latestBy(DB.results.filter(r=>r.sesi===s.id))).filter(r=>r.task!=='t0'); const seqs=rs.filter(r=>r.seq).map(r=>+r.seq);
  return Object.assign({},s,s.closing||{},s.ck||{},{jam_mulai:jam(s.start),jam_selesai:s.end?jam(s.end):'(berjalan)',durasi:s.end?mmss(s.end-s.start):'',inisial:s.inisial+(s.batal?' (dibatalkan)':''),n_tugas:rs.length,berhasil_pct:rs.length?Math.round(rs.filter(r=>r.tanpa_bantuan).length/rs.length*100):'',seq_avg:seqs.length?(seqs.reduce((a,b)=>a+b,0)/seqs.length).toFixed(2):''}); }
function csv(rows,cols,sep){ const q=v=>{ v=String(v==null?'':v); return /[";,\n\t]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }; return [cols.map(c=>q(c[1])).join(sep)].concat(rows.map(r=>cols.map(c=>q(r[c[0]])).join(sep))).join('\n'); }
function dl(name,text,type){ const b=new Blob([text],{type:type||'text/csv;charset=utf-8'}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); }
const stamp=()=>{ const d=new Date(); return tgl(d)+'_'+pad(d.getHours())+pad(d.getMinutes()); };
$('dlTasks').onclick=()=>dl('BoulderBuds_W2_hasil-tugas_'+stamp()+'.csv','﻿'+csv(DB.results.map(tRow),TCOLS,';'));
$('dlSess').onclick=()=>dl('BoulderBuds_W2_sesi_'+stamp()+'.csv','﻿'+csv(DB.sessions.map(sRow),SCOLS,';'));
$('cpTsv').onclick=async()=>{ const txt=csv(DB.results.map(tRow),TCOLS,'\t'); try{ await navigator.clipboard.writeText(txt); toast('Tabel tugas disalin — tempel di Google Sheets'); }catch(e){ toast('Browser menolak akses clipboard'); } };
$('dlJson').onclick=()=>dl('BoulderBuds_W2_cadangan_'+stamp()+'.json',JSON.stringify(DB,null,1),'application/json');
$('upJson').onchange=e=>{ const f=e.target.files[0]; if(!f) return; f.text().then(tx=>{ const d=JSON.parse(tx); const ids=new Set(DB.results.map(r=>r.id)), sid=new Set(DB.sessions.map(s=>s.id)); let a=0;
  (d.sessions||[]).forEach(s=>{ if(!sid.has(s.id)){ DB.sessions.push(s); a++; } }); (d.results||[]).forEach(r=>{ if(!ids.has(r.id)){ DB.results.push(r); a++; } }); save(); openRes(); toast(a+' data digabungkan'); }).catch(()=>toast('File tidak bisa dibaca')); e.target.value=''; };
$('clrAll').onclick=()=>{ if(!confirm('Hapus SEMUA sesi dan hasil tugas di browser ini? Unduh CSV/cadangan dulu kalau masih perlu. Tindakan ini tidak bisa dibatalkan.')) return; DB={sessions:[],results:[],active:null}; S.sess=null; save(); renderAll(); openRes(); };
$('resClose').onclick=()=>show('mRes',false);
$('btnRes').onclick=openRes;
function openRes(){ const per=T.filter(t=>!t.five).map(t=>{ const rs=Object.values(DB.sessions.reduce((m,s)=>{ const r=latestBy(DB.results.filter(x=>x.sesi===s.id))[t.id]; if(r) m[s.id]=r; return m; },{}));
    const ok=rs.filter(r=>r.tanpa_bantuan).length; const tm=rs.filter(r=>r.success).map(r=>r.ms).sort((a,b)=>a-b); const med=tm.length?tm[Math.floor((tm.length-1)/2)]:null; const seqs=rs.filter(r=>r.seq).map(r=>+r.seq);
    return `<tr><td>${t.kode}</td><td>${esc(t.title)}</td><td>${rs.length}</td><td>${rs.length?Math.round(ok/rs.length*100)+'%':'–'}</td><td>${med!=null?sec1(med)+' dtk':'–'} <span style="color:var(--ink3)">/ ${t.sec}</span></td><td>${rs.length?(rs.reduce((a,r)=>a+r.clicks,0)/rs.length).toFixed(1):'–'} <span style="color:var(--ink3)">/ ${t.min}</span></td><td>${seqs.length?(seqs.reduce((a,b)=>a+b,0)/seqs.length).toFixed(1):'–'}</td></tr>`; }).join('');
  const sess=DB.sessions.slice().reverse().map(sRow).map(s=>`<tr><td>${esc(s.inisial)}</td><td>${esc(s.pewawancara)}</td><td>${s.tanggal}</td><td>${s.jam_mulai}–${s.jam_selesai}</td><td>${s.durasi}</td><td>${s.n_tugas}</td><td>${s.berhasil_pct===''?'–':s.berhasil_pct+'%'}</td><td>${s.seq_avg||'–'}</td><td>${s.value||'–'} / ${s.ease||'–'} / ${s.nps===''||s.nps==null?'–':s.nps}</td></tr>`).join('');
  const rows=DB.results.slice().reverse().map(tRow).map(r=>`<tr><td>${r.tanggal} ${r.jam_mulai}</td><td>${esc(r.peserta)}</td><td>${r.kode}</td><td>${esc(r.judul)}</td><td><span class="pill ${r.success===false?'no':r.success?'ok':''}">${esc(r.status)}</span>${r.assisted==='Ya'?' <span class="pill warn">dibantu</span>':''}</td><td>${r.detik}</td><td>${r.clicks}/${r.target_klik}</td><td>${r.miss}</td><td>${r.seq||'–'}</td><td>${esc(r.cek)}</td><td>${esc((r.note||'').slice(0,120))}</td></tr>`).join('');
  $('resBody').innerHTML=`<h4>Rekap per tugas (semua sesi)</h4><div class="tblwrap"><table class="res"><thead><tr><th>Kode</th><th>Tugas</th><th>n</th><th>Berhasil tanpa bantuan</th><th>Median waktu / target</th><th>Rata-rata klik / target</th><th>SEQ</th></tr></thead><tbody>${per}</tbody></table></div>
   <h4>Sesi (${DB.sessions.length})</h4><div class="tblwrap"><table class="res"><thead><tr><th>Peserta</th><th>Pewawancara</th><th>Tanggal</th><th>Jam</th><th>Durasi</th><th>Tugas</th><th>Berhasil</th><th>SEQ</th><th>Value / Ease / Rek.</th></tr></thead><tbody>${sess||'<tr><td colspan="9">Belum ada sesi.</td></tr>'}</tbody></table></div>
   <h4>Semua hasil tugas (${DB.results.length})</h4><div class="tblwrap"><table class="res"><thead><tr><th>Waktu</th><th>Peserta</th><th>Kode</th><th>Tugas</th><th>Status</th><th>Dtk</th><th>Klik</th><th>Meleset</th><th>SEQ</th><th>Cek</th><th>Catatan</th></tr></thead><tbody>${rows||'<tr><td colspan="11">Belum ada hasil.</td></tr>'}</tbody></table></div>`;
  openPanel(false); show('mRes'); }

/* ---------- tools ---------- */
$('optHot').onchange=e=>P.setHot(e.target.checked);
$('btnReset').onclick=()=>{ if(S.task){ toast('Hentikan tugas dulu'); return; } P.reset('01'); toast('Prototipe direset ke layar Masuk'); };
$('jump').innerHTML='<option value="">— pilih layar —</option>'+BB.frames.filter(f=>!/anim/.test(f.n)).map(f=>`<option value="${f.n.split(' ')[0]}">${esc(f.n)}</option>`).join('');
$('jump').onchange=e=>{ const c=e.target.value; e.target.value=''; if(!c) return; if(S.task){ toast('Tidak bisa lompat saat tugas berjalan'); return; } if(/^1[01]|^02[HI]$/.test(c)) P.go(c); else P.reset(c); openPanel(false); };
function openPanel(on){ $('side').classList.toggle('open',on); }
$('btnPanel').onclick=()=>openPanel(!$('side').classList.contains('open'));
$('stage').addEventListener('click',e=>{ if(window.innerWidth<=820&&$('side').classList.contains('open')) openPanel(false); },true);
window.addEventListener('beforeunload',e=>{ if(S.task&&!S.done){ e.preventDefault(); e.returnValue=''; } });

function renderAll(){ renderSess(); renderTasks(); renderSum(); hud(); fit(); }
renderAll();
})();
