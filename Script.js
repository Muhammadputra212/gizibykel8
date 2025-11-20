/* =========================
   DATA: makanan (per 100g)
   Bisa tambahkan via admin form; default sample values.
   ========================= */
const defaultData = {
  karbo: [
    { nama: "Nasi Putih", kalori: 130, protein: 2.7, lemak: 0.3 },
    { nama: "Nasi Merah", kalori: 110, protein: 2.6, lemak: 0.9 },
    { nama: "Oatmeal", kalori: 68, protein: 2.4, lemak: 1.4 },
    { nama: "Kentang Rebus", kalori: 87, protein: 2.0, lemak: 0.1 },
    { nama: "Ubi Rebus", kalori: 86, protein: 1.6, lemak: 0.1 }
  ],
  protein: [
    { nama: "Ayam Panggang", kalori: 165, protein: 31, lemak: 3.6 },
    { nama: "Ikan Salmon", kalori: 208, protein: 20, lemak: 13 },
    { nama: "Telur Rebus", kalori: 155, protein: 13, lemak: 11 },
    { nama: "Tahu", kalori: 76, protein: 8, lemak: 4.8 },
    { nama: "Tempe", kalori: 193, protein: 20, lemak: 10.8 }
  ],
  sayur: [
    { nama: "Bayam", kalori: 23, protein: 2.9, lemak: 0.4 },
    { nama: "Brokoli", kalori: 34, protein: 2.8, lemak: 0.4 },
    { nama: "Kangkung", kalori: 19, protein: 3.2, lemak: 0.3 },
    { nama: "Wortel", kalori: 41, protein: 0.9, lemak: 0.2 }
  ],
  buah: [
    { nama: "Apel", kalori: 52, protein: 0.3, lemak: 0.2 },
    { nama: "Pisang", kalori: 89, protein: 1.1, lemak: 0.3 },
    { nama: "Jeruk", kalori: 47, protein: 0.9, lemak: 0.1 },
    { nama: "Pepaya", kalori: 43, protein: 0.5, lemak: 0.3 }
  ],
  susu: [
    { nama: "Susu Sapi (full)", kalori: 60, protein: 3.3, lemak: 3.3 },
    { nama: "Yoghurt (plain)", kalori: 59, protein: 10, lemak: 0.4 },
    { nama: "Susu Kedelai", kalori: 54, protein: 3.5, lemak: 2 }
  ]
};

let makananData = loadDatabase() || JSON.parse(JSON.stringify(defaultData));

/* =========================
   DOM refs
   ========================= */
const kategoriEl = document.getElementById('kategori');
const maxKaloriEl = document.getElementById('maxKalori');
const keywordEl = document.getElementById('keyword');
const btnCari = document.getElementById('btnCari');
const resultsEl = document.getElementById('results');
const noResultsEl = document.getElementById('noResults');

const aNama = document.getElementById('a_nama');
const aKat = document.getElementById('a_kategori');
const aKal = document.getElementById('a_kalori');
const aProt = document.getElementById('a_protein');
const aLem = document.getElementById('a_lemak');
const addItemBtn = document.getElementById('addItemBtn');
const saveDBBtn = document.getElementById('saveDBBtn');
const resetDBBtn = document.getElementById('resetDBBtn');

const dailyListEl = document.getElementById('dailyList');
const targetKalEl = document.getElementById('targetKalori');
const targetPctEl = document.getElementById('targetPct');
const progressFillEl = document.getElementById('progressFill');
const totalKalEl = document.getElementById('totalKal');
const totalProteinEl = document.getElementById('totalProtein');
const totalFatEl = document.getElementById('totalFat');
const totalItemsEl = document.getElementById('totalItems');

const clearDailyBtn = document.getElementById('clearDaily');
const exportCSVBtn = document.getElementById('exportCSV');

const nutritionCtx = document.getElementById('nutritionChart').getContext('2d');
const vennCanvas = document.getElementById('vennCanvas');
const vennInfoEl = document.getElementById('vennInfo');

const toastEl = document.getElementById('toast');
const darkToggle = document.getElementById('darkToggle');

/* =========================
   State
   ========================= */
let dailyMenu = [];
let nutritionChart = null;

/* =========================
   Init
   ========================= */
init();
function init(){
  bindEvents();
  applyDarkMode();
  updateDailyUI();
  renderVenn(); // initial
}

/* =========================
   Utils
   ========================= */
function toast(msg, t=1600){
  toastEl.textContent = msg;
  toastEl.style.opacity = 1;
  toastEl.style.transform = 'translateY(0)';
  setTimeout(()=>{ toastEl.style.opacity = 0; toastEl.style.transform = 'translateY(8px)'; }, t);
}
function capitalize(s){ return s && s[0].toUpperCase()+s.slice(1); }
function saveDatabase(){
  localStorage.setItem('makananDB', JSON.stringify(makananData));
  toast('Database disimpan ke localStorage');
}
function loadDatabase(){
  try{
    const raw = localStorage.getItem('makananDB');
    if(!raw) return null;
    return JSON.parse(raw);
  } catch(e){ console.error(e); return null; }
}
function resetDatabase(){
  makananData = JSON.parse(JSON.stringify(defaultData));
  localStorage.removeItem('makananDB');
  toast('Database dikembalikan ke default');
  // force re-render if needed
}

/* =========================
   Event bindings
   ========================= */
function bindEvents(){
  btnCari.addEventListener('click', handleSearch);
  addItemBtn.addEventListener('click', handleAddItem);
  saveDBBtn.addEventListener('click', ()=>{ saveDatabase(); });
  resetDBBtn.addEventListener('click', ()=>{ if(confirm('Reset data ke default?')){ resetDatabase(); renderVenn(); toast('Reset selesai'); }});
  clearDailyBtn.addEventListener('click', ()=>{ dailyMenu=[]; updateDailyUI(); toast('Menu harian dibersihkan'); });
  exportCSVBtn.addEventListener('click', exportCSV);
  darkToggle.addEventListener('change', toggleDarkMode);
  targetKalEl.addEventListener('change', updateDailyUI);

  // Venn interactivity: drag & click
  setupVennInteractions();
}

/* =========================
   SEARCH & RENDER RESULTS
   ========================= */
function handleSearch(){
  const cat = kategoriEl.value;
  const maxK = parseFloat(maxKaloriEl.value);
  const keyword = (keywordEl.value||'').trim().toLowerCase();

  resultsEl.innerHTML = ''; noResultsEl.style.display = 'none';

  if(!cat){ alert('Pilih kategori terlebih dahulu'); return; }
  if(isNaN(maxK)){ alert('Isi batas kalori valid (angka)'); return; }

  const pool = makananData[cat] || [];
  const filtered = pool.filter(it=>{
    const okKal = it.kalori <= maxK;
    const okKey = !keyword || it.nama.toLowerCase().includes(keyword);
    return okKal && okKey;
  });

  if(filtered.length === 0){
    noResultsEl.style.display = 'block';
    return;
  }

  filtered.forEach(item => {
    const div = document.createElement('div');
    div.className = 'result-item';
    div.innerHTML = `
      <div>
        <strong>${item.nama}</strong>
        <div class="meta">Kalori: ${item.kalori} kcal • Protein: ${item.protein} g • Lemak: ${item.lemak} g</div>
      </div>
      <div class="actions">
        <button class="small-btn add-btn">➕ Tambah</button>
        <button class="small-btn info-btn">ℹ️ Detail</button>
      </div>
    `;
    // add event listeners
    div.querySelector('.add-btn').addEventListener('click', ()=>{
      addToDaily(item, cat);
    });
    div.querySelector('.info-btn').addEventListener('click', ()=>{
      alert(`${item.nama}\nKalori: ${item.kalori} kcal\nProtein: ${item.protein} g\nLemak: ${item.lemak} g`);
    });
    resultsEl.appendChild(div);
  });

  document.querySelector('.results').scrollIntoView({behavior:'smooth'});
}

/* =========================
   ADMIN: Add item
   ========================= */
function handleAddItem(){
  const nama = (aNama.value || '').trim();
  const kat = aKat.value;
  const kal = parseFloat(aKal.value);
  const prot = parseFloat(aProt.value) || 0;
  const lem = parseFloat(aLem.value) || 0;

  if(!nama || !kat || isNaN(kal)){ alert('Isi nama, kategori, dan kalori yang valid'); return; }

  makananData[kat] = makananData[kat] || [];
  makananData[kat].push({ nama, kalori: kal, protein: prot, lemak: lem });
  toast(`Item ditambahkan: ${nama}`);
  // clear form
  aNama.value=''; aKal.value=''; aProt.value=''; aLem.value='';
  // auto show item in results if current filters match
  if(kat === kategoriEl.value && (!maxKaloriEl.value || kal <= parseFloat(maxKaloriEl.value))) handleSearch();
  renderVenn();
}

/* =========================
   DAILY MENU: add, remove, update totals & progress
   ========================= */
function addToDaily(item, cat){
  dailyMenu.push({ nama: item.nama, kalori: item.kalori, protein: item.protein, lemak: item.lemak, cat });
  updateDailyUI();
  toast(`Ditambahkan: ${item.nama}`);
}

function removeFromDaily(idx){
  const removed = dailyMenu.splice(idx,1)[0];
  updateDailyUI();
  toast(`Dihapus: ${removed.nama}`);
}

function updateDailyUI(){
  dailyListEl.innerHTML = '';
  dailyMenu.forEach((it, idx)=>{
    const div = document.createElement('div');
    div.className = 'daily-item';
    div.innerHTML = `
      <div>
        <strong>${it.nama}</strong>
        <div class="meta">${capitalize(it.cat)} • ${it.kalori} kcal</div>
      </div>
      <div class="actions">
        <button class="small-btn remove-btn">🗑️</button>
      </div>
    `;
    div.querySelector('.remove-btn').addEventListener('click', ()=> removeFromDaily(idx));
    dailyListEl.appendChild(div);
  });

  // totals
  const totalKal = dailyMenu.reduce((s,i)=>s+i.kalori,0);
  const totalProtein = dailyMenu.reduce((s,i)=>s+i.protein,0);
  const totalFat = dailyMenu.reduce((s,i)=>s+i.lemak,0);

  totalKalEl.textContent = totalKal;
  totalProteinEl.textContent = totalProtein.toFixed(1);
  totalFatEl.textContent = totalFat.toFixed(1);
  totalItemsEl.textContent = dailyMenu.length;

  // progress to target
  const target = parseFloat(targetKalEl.value) || 2000;
  const pct = target > 0 ? Math.round((totalKal / target) * 100) : 0;
  const clamped = Math.min(200, Math.max(0, pct));
  targetPctEl.textContent = `${pct}%`;
  progressFillEl.style.width = `${Math.min(100, clamped)}%`;
  // color change
  if(pct < 75) progressFillEl.style.background = 'var(--accent)';
  else if(pct < 100) progressFillEl.style.background = 'var(--warning)';
  else progressFillEl.style.background = 'var(--danger)';

  updateChart(totalKal, totalProtein, totalFat);
  renderVenn();
}

/* =========================
   Chart: menunjukkan total Kalori/Protein/Lemak
   ========================= */
function updateChart(kal, prot, fat){
  const data = [kal, Number(prot.toFixed(1)), Number(fat.toFixed(1))];
  if(nutritionChart) nutritionChart.destroy();
  nutritionChart = new Chart(nutritionCtx, {
    type: 'bar',
    data: {
      labels: ['Kalori (kcal)', 'Protein (g)', 'Lemak (g)'],
      datasets: [{
        label: 'Total nutrisi (menu harian)',
        data,
        backgroundColor: ['#6fd39c','#58c389','#8de4af'],
        borderColor: ['#4fb56f','#3f9a5a','#6fcf8d'],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:{callbacks:{label: ctx => ctx.parsed.y ? ctx.parsed.y : ctx.parsed}}}
    }
  });
}

/* =========================
   VENN 3-set interactive
   - 3 draggable circles (A=karbo, B=protein, C=sayur)
   - click region => show items belonging to that region
   ========================= */
function setupVennInteractions(){
  const canvas = vennCanvas;
  const ctx = canvas.getContext('2d');

  // initial circles
  const circles = [
    { id: 'A', label: 'Karbo', x: 120, y: 100, r: 80, color: '#6fd39c' },
    { id: 'B', label: 'Protein', x: 240, y: 100, r: 80, color: '#8de4af' },
    { id: 'C', label: 'Sayur', x: 180, y: 180, r: 80, color: '#baf3d0' }
  ];

  let dragIdx = null;
  let isPointerDown = false;
  let offset = {x:0,y:0};

  function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.globalAlpha = 0.55;
    circles.forEach(c => { ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(c.x,c.y,c.r,0,Math.PI*2); ctx.fill(); });
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#063a2b'; ctx.font = '14px Poppins';
    ctx.fillText(circles[0].label, circles[0].x - 30, circles[0].y - circles[0].r - 8);
    ctx.fillText(circles[1].label, circles[1].x - 30, circles[1].y - circles[1].r - 8);
    ctx.fillText(circles[2].label, circles[2].x - 24, circles[2].y + circles[2].r + 18);
  }

  function pointInCircle(px,py,c){ return (px-c.x)*(px-c.x)+(py-c.y)*(py-c.y) <= c.r*c.r; }

  // detect region index on click (returns string key like 'A','B','C','AB','AC','BC','ABC','none')
  function regionAtPoint(px,py){
    const hits = circles.map(c => pointInCircle(px,py,c));
    const key = hits.map((h,i)=>h ? ['A','B','C'][i] : '').join('');
    return key || 'none';
  }

  // show items in region
  function showRegionItems(regionKey){
    if(regionKey === 'none'){ vennInfoEl.textContent = 'Klik pada salah satu regio (A/B/C/irisan) untuk melihat item.'; return; }
    // build sets
    const setA = (makananData.karbo || []).map(i=>i.nama);
    const setB = (makananData.protein || []).map(i=>i.nama);
    const setC = (makananData.sayur || []).map(i=>i.nama);

    // helper to test membership
    function inA(n){ return setA.includes(n); }
    function inB(n){ return setB.includes(n); }
    function inC(n){ return setC.includes(n); }

    // universe: all items across all categories
    const universe = Object.values(makananData).flat().map(i=>({nama:i.nama, kalori:i.kalori, protein:i.protein, lemak:i.lemak, cat:findCategory(i.nama)}));

    // filter by regionKey
    const items = universe.filter(it=>{
      const a = inA(it.nama), b = inB(it.nama), c = inC(it.nama);
      // match regionKey
      if(regionKey === 'A') return a && !b && !c;
      if(regionKey === 'B') return b && !a && !c;
      if(regionKey === 'C') return c && !a && !b;
      if(regionKey === 'AB') return a && b && !c;
      if(regionKey === 'AC') return a && c && !b;
      if(regionKey === 'BC') return b && c && !a;
      if(regionKey === 'ABC') return a && b && c;
      return false;
    });

    if(items.length === 0){ vennInfoEl.textContent = `Region ${regionKey}: Tidak ada item.`; return; }

    // render list into vennInfoEl
    vennInfoEl.innerHTML = `<strong>Region ${regionKey} (${items.length})</strong><br>` + items.map(it=>`${it.nama} — ${it.kalori} kcal • P ${it.protein}g • L ${it.lemak}g <small>(${it.cat})</small>`).join('<br>');
  }

  // find category of item name
  function findCategory(name){
    for(const k of Object.keys(makananData)){
      if(makananData[k].some(i=>i.nama === name)) return k;
    }
    return 'lain';
  }

  // pointer events (works for mouse & touch)
  canvas.addEventListener('pointerdown', (e)=>{
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    isPointerDown = true;
    // check dragging target (topmost circle hit: check reverse order)
    for(let i = circles.length -1; i>=0; i--){
      if(pointInCircle(x,y,circles[i])){ dragIdx = i; offset.x = x - circles[i].x; offset.y = y - circles[i].y; break; }
    }
    // if click on empty or any region not dragging, show region items
    if(dragIdx === null){
      const region = regionAtPoint(x,y);
      showRegionItems(region);
    }
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e)=>{
    if(!isPointerDown || dragIdx === null) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    circles[dragIdx].x = x - offset.x;
    circles[dragIdx].y = y - offset.y;
    draw();
  });

  canvas.addEventListener('pointerup', (e)=>{
    isPointerDown = false; dragIdx = null;
    canvas.releasePointerCapture(e.pointerId);
  });

  // initial draw
  draw();

  // expose draw for external re-render (when data changes)
  window._reDrawVenn = draw;
}

/* =========================
   Venn render wrapper (call after data / dailyMenu updates)
   ========================= */
function renderVenn(){
  if(window._reDrawVenn) window._reDrawVenn();
  // default info text
  vennInfoEl.textContent = 'Klik regio pada diagram (A/B/C/irisan) untuk melihat item dari dataset.';
}

/* =========================
   Save DB & Export CSV
   ========================= */
function exportCSV(){
  if(dailyMenu.length === 0){ toast('Tidak ada data untuk diexport'); return; }
  const header = ['Nama','Kategori','Kalori(kcal)','Protein(g)','Lemak(g)'];
  const rows = dailyMenu.map(i => [i.nama, i.cat, i.kalori, i.protein, i.lemak]);
  const csvContent = [header, ...rows].map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csvContent], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'menu_harian.csv'; a.click();
  URL.revokeObjectURL(url);
  toast('Export CSV dimulai');
}

/* =========================
   Dark mode
   ========================= */
function toggleDarkMode(e){
  const enabled = e.target.checked;
  document.body.classList.toggle('dark', enabled);
  localStorage.setItem('darkMode', enabled ? '1' : '0');
}
function applyDarkMode(){
  const val = localStorage.getItem('darkMode') || '0';
  const enabled = val === '1';
  darkToggle.checked = enabled;
  document.body.classList.toggle('dark', enabled);
}

/* =========================
   Helpers
   ========================= */
function findCategory(name){
  for(const k of Object.keys(makananData)){
    if(makananData[k].some(i=>i.nama === name)) return k;
  }
  return 'lain';
}

/* =========================
   Initialize DB from storage if exist
   ========================= */
(function(){
  const stored = loadDatabase();
  if(stored) makananData = stored;
})();
