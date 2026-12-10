/* Skenario usability test mandiri — BoulderBuds Wave 2 (B14)
   scn  : teks singkat yang dibaca responden
   goal : kondisi tugas dianggap berhasil (dicek otomatis)
   mc   : 1 pertanyaan pilihan (cek pemahaman) — opsional
   min/sec : benchmark klik & detik (hanya untuk tim, tidak ditampilkan ke responden) */
window.TASKS=[
 {id:'t1',kode:'C1.1',title:'Buat akun',start:'01',min:8,sec:90,
  scn:'Kamu belum punya akun. Daftar (boleh pakai nama & email contoh), lalu masuk sampai ke beranda.',
  goal:s=>s.visited.has('01B')&&['02A','02B'].includes(s.base)},
 {id:'t2',kode:'C1.2',title:'Buat grup & undang teman',start:'02B',min:4,sec:60,
  scn:'Buat grup bernama "Bouldering Jumat UI", lalu undang temanmu lewat WhatsApp.',
  mc:{q:'Biasanya kamu mengajak teman ke grup lewat…',o:['Link di WhatsApp','Kode undangan','Cari dari daftar teman','Lainnya'],a:-1},
  goal:s=>s.visited.has('02C')&&/^03/.test(s.base),
  check:s=>'Bagikan ke WhatsApp: '+(s.taps.includes('Btn_Share_WA')?'Ya':'Tidak')},
 {id:'t3',kode:'C1.3A',title:'Gabung pakai kode',start:'02A',min:5,sec:45,
  scn:'Temanmu mengirim kode undangan BD7K14. Masukkan kodenya dan gabung ke grupnya.',
  goal:s=>s.stack.includes('10C')},
 {id:'t6',kode:'C2.1',title:'Isi waktu luang',start:'03A',min:7,sec:60,
  scn:'Minggu ini kamu luang Selasa sore, Kamis malam, dan Sabtu pagi–siang. Isi lalu simpan.',
  goal:s=>s.stack.includes('10B'),
  mc:{q:'Mengisi per blok (pagi/siang/sore/malam) menurutmu…',o:['Pas','Kurang detail, mau jam pasti','Ribet'],a:-1},
  check:s=>{ const W='04 Waktu Luang/'; const ok=['Sel Sore','Kam Malam','Sab Pagi','Sab Siang'].every(k=>s.v(W+k)!=='Kosong')&&+s.v(W+'jumlah dipilih')===4; return 'Blok tepat: '+(ok?'Ya':'Tidak')+' ('+s.v(W+'jumlah dipilih')+' blok)'; }},
 {id:'t7',kode:'C2.2',title:'Isi jadwal secepatnya',start:'04',min:2,sec:20,
  scn:'Jadwalmu minggu ini sama dengan minggu lalu. Isi dengan cara paling cepat.',
  goal:s=>s.taps.includes('Btn_4_CopyLastWeek'),
  mc:{q:'Seberapa sering jadwal mingguanmu sama dengan minggu lalu?',o:['Hampir selalu','Kadang-kadang','Jarang'],a:-1}},
 {id:'t8',kode:'C2.3',title:'Cek privasi',start:'02A',min:3,sec:30,
  scn:'Cari tahu apa saja yang bisa dilihat temanmu tentang jadwalmu.',
  goal:s=>s.base==='09C',
  mc:{q:'Apa yang bisa dilihat temanmu?',o:['Semua detail jadwalku','Nama kuliah & acaraku','Hanya kapan aku luang','Tidak tahu'],a:2}},
 {id:'t9',kode:'C2.4',title:'Cari waktu manjat bareng',start:'02A',min:4,sec:45,
  scn:'Cari waktu terbaik untuk manjat bareng grup Bouldering Jumat UI minggu ini.',
  goal:s=>s.base==='05'&&s.v('Grup/nama')==='Bouldering Jumat UI',
  check:s=>'Lewat tombol "Cari waktu bareng": '+(s.taps.includes('Btn_Banner_CTA')?'Ya':'Tidak'),
  mc:{q:'Angka seperti "4/5" di kotak hari artinya…',o:['Rating tempat 4 dari 5','4 dari 5 anggota luang','4 dari 5 jam terisi','Tidak tahu'],a:1}},
 {id:'t10',kode:'C2.4b',title:'Grup tanpa waktu cocok',start:'02A',min:4,sec:45,
  scn:'Sekarang coba untuk grup Depok Weekend Boulder. Kalau belum ada waktu yang cocok, pilih langkah yang menurutmu paling masuk akal.',
  goal:s=>s.taps.some(t=>/^Sug_/.test(t)),
  check:s=>'Pilihan: '+({Sug_Ingatkan:'Ingatkan yang belum isi',Sug_NextWeek:'Minggu depan',Sug_Nearest:'Irisan terdekat'}[s.taps.filter(t=>/^Sug_/.test(t)).pop()]||'-'),
  mc:{q:'Saat muncul "belum ada waktu yang cocok", kamu tahu harus apa?',o:['Ya, jelas','Agak bingung','Tidak tahu'],a:-1}},
 {id:'t11',kode:'C3.1',title:'Kirim ajakan manjat',start:'05',min:6,sec:60,
  scn:'Ajak grupmu manjat Jumat sore di Bremgra Indoor Climbing, level Beginner, lalu kirim ajakannya.',
  goal:s=>s.stack.includes('10A'),
  check:s=>'Gym Bremgra: '+(s.v('06 Ajakan/gym Bremgra Indoor Climbing')==='On'?'Ya':'Tidak'),
  mc:{q:'Info apa yang paling penting buatmu di sebuah ajakan manjat?',o:['Tanggal & jam','Lokasi gym','Siapa saja yang ikut','Level'],a:-1}},
 {id:'t12',kode:'C3.2',title:'Jawab ajakan',start:'02A',min:2,sec:20,
  scn:'Ada ajakan manjat Minggu 14 Des. Kamu belum yakin bisa datang. Jawab ajakannya.',
  goal:s=>s.v('07B RSVP/jawaban')==='Mungkin',
  check:s=>'Jawaban: '+s.v('07B RSVP/jawaban'),
  mc:{q:'Pilihan "Mungkin" berguna buatmu?',o:['Ya, aku sering belum pasti','Biasa saja','Tidak perlu'],a:-1}},
 {id:'t13',kode:'C3.3',title:'Cek status sesi',start:'02A',min:2,sec:20,
  scn:'Cari tahu apakah sesi manjat Jumat 12 Des sudah pasti jalan.',
  goal:s=>s.base==='07A',
  mc:{q:'Sesi Jumat 12 Des itu…',o:['Masih menunggu peserta','Sudah pasti jalan','Dibatalkan','Tidak tahu'],a:1}}
];
/* Pertanyaan akhir (singkat) */
/* Hambatan setelah tiap tugas (boleh pilih lebih dari satu) */
window.HAMBATAN=['Lancar, tidak ada','Bingung mulai dari mana','Tombol/menu sulit ditemukan','Teks/istilah membingungkan','Langkahnya kebanyakan','Tampilan kurang jelas'];
window.FINAL=[
 {id:'umux1',type:'scale',min:1,max:7,q:'BoulderBuds memenuhi kebutuhanku untuk janjian manjat.',lo:'Sangat tidak setuju',hi:'Sangat setuju'},
 {id:'umux2',type:'scale',min:1,max:7,q:'BoulderBuds mudah dipakai.',lo:'Sangat tidak setuju',hi:'Sangat setuju'},
 {id:'nps',type:'scale',min:0,max:10,q:'Seberapa mungkin kamu merekomendasikan BoulderBuds ke teman manjatmu?',lo:'Tidak mungkin',hi:'Pasti'},
 {id:'alat',type:'chips',multi:true,q:'Sekarang kamu janjian manjat lewat apa?',o:['Grup WhatsApp','Chat pribadi','Instagram / Line','Catatan / spreadsheet','Lainnya']},
 {id:'banding',type:'chips',q:'Dibanding cara kamu sekarang, BoulderBuds…',o:['Lebih cepat','Sama saja','Lebih lambat']},
 {id:'fitur',type:'chips',q:'Fitur mana yang paling berguna buatmu?',o:['Isi waktu luang','Cari waktu bareng (x/5)','Ajakan & jawab hadir','Salin jadwal minggu lalu','Gabung pakai kode','Privasi jadwal']},
 {id:'ubah',type:'text',q:'Satu hal yang paling ingin kamu ubah atau tambah?'}
];
/* Checklist Y/N skrip — dihitung otomatis untuk tim */
window.CHECKLIST=[
 {id:'k1',t:'Membuat grup & membagikan tautan',f:r=>r.t2&&r.t2.success},
 {id:'k2',t:'Mengisi waktu luang ≤ 1 menit',f:r=>r.t6&&r.t6.success&&r.t6.ms<=60000},
 {id:'k3',t:'Menemukan "Salin jadwal minggu lalu"',f:r=>r.t7&&r.t7.success},
 {id:'k4',t:'Paham hanya waktu luang yang dibagikan',f:r=>r.t8&&r.t8.mcOk===true},
 {id:'k5',t:'Paham arti angka x/5',f:r=>r.t9&&r.t9.mcOk===true},
 {id:'k6',t:'Membuat ajakan sesi lengkap',f:r=>r.t11&&r.t11.success},
 {id:'k7',t:'Menjawab kehadiran (Mungkin)',f:r=>r.t12&&r.t12.success},
 {id:'k8',t:'Paham status Terkonfirmasi',f:r=>r.t13&&r.t13.mcOk===true},
 {id:'k9',t:'Alur inti (isi jadwal → cek status) ≤ 5 menit',f:r=>{ const a=['t6','t9','t11','t13'].map(k=>r[k]); return a.every(x=>x&&x.success)&&a.reduce((n,x)=>n+x.ms,0)<=300000; }}
];
