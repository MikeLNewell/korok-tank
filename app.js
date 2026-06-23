/* ============================================================
   Eddy & Felix's Korok Forest Aquarium Log — app.js
   Pure front-end. Data in localStorage. No backend.
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Parameter definitions ---------- */
  const PARAMS = [
    { key:"ph",      name:"pH",            unit:"",      emoji:"⚗️", hint:"how acidic or alkaline the water is", step:"0.1" },
    { key:"phHigh",  name:"High-range pH", unit:"",      emoji:"🔮", hint:"a more detailed alkaline-water test (a different scale, not a separate condition)", step:"0.1" },
    { key:"ammonia", name:"Ammonia",       unit:"ppm",   emoji:"☠️", hint:"a harmful waste chemical", step:"0.05" },
    { key:"nitrite", name:"Nitrite",       unit:"ppm",   emoji:"⚠️", hint:"another harmful waste chemical", step:"0.05" },
    { key:"nitrate", name:"Nitrate",       unit:"ppm",   emoji:"🍂", hint:"waste that builds up over time", step:"1" },
    { key:"temp",    name:"Temperature",   unit:"°C",    emoji:"🌡️", hint:"how warm the tank water is", step:"0.1" },
    { key:"gh",      name:"General hardness (GH)", unit:"ppm", emoji:"💎", hint:"general mineral content (optional)", step:"1", optional:true },
    { key:"kh",      name:"Carbonate hardness (KH)", unit:"ppm", emoji:"🪨", hint:"carbonate buffering (optional)", step:"1", optional:true },
    { key:"tds",     name:"Total dissolved solids (TDS)", unit:"ppm", emoji:"✨", hint:"all dissolved stuff in the water (optional)", step:"1", optional:true }
  ];
  const PARAM_BY_KEY = Object.fromEntries(PARAMS.map(p => [p.key, p]));

  /* ---------- Target profiles (low/high; null = not checked) ---------- */
  const PROFILES = {
    cycling: {
      ph:[6.5,7.8], phHigh:[7.4,8.4], ammonia:[0,4], nitrite:[0,5], nitrate:[0,40],
      temp:[22,28], gh:[null,null], kh:[null,null], tds:[null,null]
    },
    tropical: {
      ph:[6.5,7.5], phHigh:[7.4,8.0], ammonia:[0,0], nitrite:[0,0], nitrate:[0,40],
      temp:[24,27], gh:[60,160], kh:[50,140], tds:[100,300]
    }
  };

  const MILESTONES = [
    { key:"filled",   emoji:"🪣", name:"Tank filled" },
    { key:"filter",   emoji:"🌀", name:"Filter started" },
    { key:"firsttest",emoji:"🔬", name:"First water test" },
    { key:"plants",   emoji:"🌿", name:"Plants added" },
    { key:"cycled",   emoji:"♻️", name:"Aquarium cycled" },
    { key:"firstfish",emoji:"🐟", name:"First fish added" },
    { key:"firstwc",  emoji:"💧", name:"First water change" },
    { key:"decor",    emoji:"🪵", name:"New decoration added" }
  ];

  /* ---------- Storage ---------- */
  const LS = {
    tests:   "kf_tests",
    settings:"kf_settings",
    milestones:"kf_milestones",
    seeded:  "kf_seeded"
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);

  function load(key, fallback){
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch(e){ return fallback; }
  }
  function save(key, val){ localStorage.setItem(key, JSON.stringify(val)); }

  let state = {
    tests: [],
    settings: { targets: clone(PROFILES.tropical), profile:"tropical", tempUnit:"C" },
    milestones: {}
  };

  function clone(o){ return JSON.parse(JSON.stringify(o)); }

  /* ---------- Demo data ---------- */
  function demoTests(){
    const today = new Date();
    const mk = (daysAgo, vals, tester, notes, wc) => {
      const d = new Date(today); d.setDate(d.getDate()-daysAgo);
      return Object.assign({ id:uid(), date:d.toISOString().slice(0,10), tester, notes:notes||"", waterChange: wc ?? null }, vals);
    };
    return [
      mk(28,{ph:7.8,phHigh:null,ammonia:1.0,nitrite:0,nitrate:0,temp:24.5,gh:80,kh:60,tds:140},"Adult helper","Tank just filled, started the filter. Added a little ammonia to begin cycling.",null),
      mk(24,{ph:7.6,phHigh:null,ammonia:2.0,nitrite:0.5,nitrate:5,temp:25,gh:80,kh:60,tds:150},"Both","Nitrite showing up! The good bacteria are growing.",null),
      mk(19,{ph:7.4,phHigh:null,ammonia:0.5,nitrite:2.0,nitrate:10,temp:25,gh:85,kh:60,tds:160},"Eddy","Added some plants today 🌿",null),
      mk(14,{ph:7.2,phHigh:null,ammonia:0,nitrite:1.0,nitrate:20,temp:25.5,gh:85,kh:55,tds:170},"Felix","Water looked a tiny bit cloudy.",null),
      mk(9, {ph:7.0,phHigh:null,ammonia:0,nitrite:0,nitrate:30,temp:26,gh:90,kh:55,tds:180},"Both","Tank is cycled! Ammonia and nitrite both zero 🎉",null),
      mk(7, {ph:7.0,phHigh:null,ammonia:0,nitrite:0,nitrate:20,temp:26,gh:90,kh:55,tds:175},"Adult helper","First water change. Added 3 little fish.",25),
      mk(3, {ph:7.1,phHigh:null,ammonia:0,nitrite:0,nitrate:25,temp:26.2,gh:90,kh:55,tds:180},"Eddy","Fed the fish. They are happy and swimming around!",null),
      mk(0, {ph:7.0,phHigh:null,ammonia:0,nitrite:0,nitrate:15,temp:26,gh:88,kh:55,tds:170},"Felix","Cleaned the filter sponge in old tank water.",20)
    ];
  }
  function demoMilestones(){
    const today=new Date(); const ago=n=>{const d=new Date(today);d.setDate(d.getDate()-n);return d.toISOString().slice(0,10);};
    return { filled:ago(28), filter:ago(28), firsttest:ago(28), plants:ago(19), cycled:ago(9), firstfish:ago(7), firstwc:ago(7), decor:ago(14) };
  }

  function seedDemo(force){
    state.tests = demoTests();
    state.milestones = demoMilestones();
    if (force) state.settings = { targets: clone(PROFILES.tropical), profile:"tropical", tempUnit: state.settings.tempUnit||"C" };
    persist();
  }

  function persist(){
    save(LS.tests, state.tests);
    save(LS.settings, state.settings);
    save(LS.milestones, state.milestones);
  }

  function init(){
    state.tests = load(LS.tests, null);
    state.settings = load(LS.settings, null) || { targets: clone(PROFILES.tropical), profile:"tropical", tempUnit:"C" };
    state.milestones = load(LS.milestones, null) || {};
    if (!Array.isArray(state.tests) || !localStorage.getItem(LS.seeded)){
      if (!Array.isArray(state.tests) || state.tests.length===0){
        seedDemo(false);
      }
      localStorage.setItem(LS.seeded,"1");
    }
    if (!state.settings.targets) state.settings.targets = clone(PROFILES.tropical);
    if (!state.settings.tempUnit) state.settings.tempUnit = "C";
  }

  /* ---------- Helpers ---------- */
  const $  = (s,el=document)=>el.querySelector(s);
  const $$ = (s,el=document)=>Array.from(el.querySelectorAll(s));
  const sortedTests = ()=> [...state.tests].sort((a,b)=> a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const latestTest  = ()=> { const s=sortedTests(); return s[s.length-1] || null; };

  function tempConvert(c, unit){ return unit==="F" ? (c*9/5+32) : c; }
  function fmtTemp(c){ if(c==null||c==="")return null; const u=state.settings.tempUnit; const v=tempConvert(Number(c),u); return { v:round(v,1), unit:"°"+u }; }
  function round(n,d){ const f=Math.pow(10,d); return Math.round(n*f)/f; }

  // status for one value vs target. returns 'ok'|'warn'|'bad'|'none'
  function statusFor(key, value){
    if (value==null || value==="" || isNaN(value)) return "none";
    const t = state.settings.targets[key];
    if (!t || (t[0]==null && t[1]==null)) return "none";
    const v = Number(value);
    const lo = t[0], hi = t[1];
    // toxic params: any amount above target high is bad (ammonia/nitrite)
    const toxic = key==="ammonia" || key==="nitrite";
    let withinLow  = (lo==null) || v >= lo;
    let withinHigh = (hi==null) || v <= hi;
    if (withinLow && withinHigh) return "ok";
    // how far out?
    if (toxic){
      if (hi!=null && v > hi) return v > hi + Math.max(0.5, hi*0.5+0.5) ? "bad" : "bad"; // toxic out = needs attention
    }
    // soft margin: small overshoot = warn, big = bad
    const range = (hi!=null && lo!=null) ? (hi-lo) : Math.max(Math.abs(hi??lo)||1,1);
    const margin = Math.max(range*0.15, 0.0001);
    let over = 0;
    if (lo!=null && v<lo) over = lo - v;
    if (hi!=null && v>hi) over = Math.max(over, v - hi);
    return over <= margin ? "warn" : "bad";
  }

  const STATUS_META = {
    ok:  { label:"All looking healthy", icon:"🌿", short:"Healthy" },
    warn:{ label:"Keep an eye on this", icon:"👀", short:"Watch" },
    bad: { label:"Needs attention",     icon:"🔔", short:"Attention" },
    none:{ label:"No recent test recorded", icon:"🍃", short:"No target" }
  };
  const RANK = { ok:0, none:0, warn:1, bad:2 };

  function overallStatus(test){
    if (!test) return "none";
    // A saved test exists, so the baseline is "ok" — only downgrade if a
    // parameter is out of its target range.
    let worst = "ok";
    PARAMS.forEach(p=>{
      const s = statusFor(p.key, test[p.key]);
      if (RANK[s] > RANK[worst]) worst = s;
    });
    return worst;
  }

  function fmtDate(iso){
    if(!iso) return "—";
    const d = new Date(iso+"T00:00:00");
    return d.toLocaleDateString(undefined,{ weekday:"short", day:"numeric", month:"short", year:"numeric" });
  }
  function shortDate(iso){ const d=new Date(iso+"T00:00:00"); return d.toLocaleDateString(undefined,{day:"numeric",month:"short"}); }

  /* ============================================================
     NAVIGATION
     ============================================================ */
  function navTo(view){
    $$(".view").forEach(v=>v.classList.toggle("is-active", v.id==="view-"+view));
    $$(".nav-link").forEach(b=>b.classList.toggle("is-active", b.dataset.nav===view));
    $("#siteNav").classList.remove("open");
    $("#navToggle").setAttribute("aria-expanded","false");
    window.scrollTo({top:0,behavior:"smooth"});
    if (view==="dashboard") renderDashboard();
    if (view==="trends") renderTrends();
    if (view==="journal") renderJournal();
    if (view==="settings") renderSettings();
  }
  document.addEventListener("click", e=>{
    const nav = e.target.closest("[data-nav]");
    if (nav){ e.preventDefault(); navTo(nav.dataset.nav); }
  });
  $("#navToggle").addEventListener("click", ()=>{
    const nav=$("#siteNav"); const open=nav.classList.toggle("open");
    $("#navToggle").setAttribute("aria-expanded", String(open));
  });

  /* ============================================================
     DASHBOARD
     ============================================================ */
  function renderDashboard(){
    const t = latestTest();
    const overall = overallStatus(t);
    const banner = $("#healthBanner");
    banner.className = "health-banner " + (t ? overall : "none");
    const meta = t ? STATUS_META[overall] : STATUS_META.none;
    $("#healthIcon").textContent = meta.icon;
    $("#healthLabel").textContent = t ? meta.label : "No recent test recorded";
    $("#healthDetail").textContent = t
      ? "Based on the test from " + fmtDate(t.date) + (overall==="bad" ? " — check the cards below." : overall==="warn" ? " — a couple of things to watch." : overall==="ok" ? " — great job!" : ".")
      : "Add your first water test to wake the forest spirit.";

    // meta cards
    const wcText = t && t.waterChange!=null ? t.waterChange+"%" : "—";
    const lastWcTest = sortedTests().reverse().find(x=>x.waterChange!=null);
    const metaRow = $("#metaRow");
    metaRow.innerHTML = "";
    const metas = [
      { lbl:"📅 Latest test", val: t ? shortDate(t.date) : "—" },
      { lbl:"🧒 Tested by", val: t ? t.tester : "—" },
      { lbl:"💧 Last water change", val: lastWcTest ? (lastWcTest.waterChange+"% · "+shortDate(lastWcTest.date)) : "None yet" },
      { lbl:"📝 Notes", val: t && t.notes ? (t.notes.length>40?t.notes.slice(0,40)+"…":t.notes) : "—" }
    ];
    metas.forEach(m=>{
      const c=document.createElement("div"); c.className="meta-card";
      c.innerHTML = `<div class="lbl">${m.lbl}</div><div class="val">${escapeHtml(m.val)}</div>`;
      metaRow.appendChild(c);
    });

    // reading cards
    const grid = $("#readingGrid");
    grid.innerHTML = "";
    PARAMS.forEach(p=>{
      const raw = t ? t[p.key] : null;
      const has = raw!=null && raw!=="";
      const st = t ? statusFor(p.key, raw) : "none";
      let displayVal, unit=p.unit;
      if (p.key==="temp" && has){ const ft=fmtTemp(raw); displayVal=ft.v; unit=ft.unit; }
      else displayVal = has ? raw : "—";
      const tgt = state.settings.targets[p.key];
      let tgtText = "No target set";
      if (tgt && (tgt[0]!=null || tgt[1]!=null)){
        let lo=tgt[0], hi=tgt[1];
        if (p.key==="temp"){ if(lo!=null)lo=round(tempConvert(lo,state.settings.tempUnit),1); if(hi!=null)hi=round(tempConvert(hi,state.settings.tempUnit),1); }
        if (lo!=null && hi!=null && lo===hi) tgtText = "Target: "+lo+(p.key==="temp"?unit:" "+p.unit);
        else tgtText = "Target: " + (lo!=null?lo:"–") + "–" + (hi!=null?hi:"–") + (p.key==="temp"?unit:(p.unit?" "+p.unit:""));
      }
      const sm = STATUS_META[st];
      const c=document.createElement("div"); c.className="reading-card "+st;
      c.innerHTML = `
        <div class="rc-head">
          <span class="rc-name">${p.emoji} ${escapeHtml(p.name)}</span>
          <span class="rc-status ${st}">${st==="ok"?"✓":st==="warn"?"!":st==="bad"?"✕":"–"} ${sm.short}</span>
        </div>
        <div class="rc-val">${escapeHtml(String(displayVal))}${has&&unit?` <small>${unit}</small>`:""}</div>
        <div class="rc-target">${escapeHtml(tgtText)}</div>`;
      grid.appendChild(c);
    });
  }

  /* ============================================================
     ADD TEST FORM
     ============================================================ */
  let editingId = null;

  function buildFormFields(){
    const wrap = $("#numberFields");
    wrap.innerHTML = "";
    PARAMS.forEach(p=>{
      const unit = p.key==="temp" ? ("°"+state.settings.tempUnit) : p.unit;
      const f=document.createElement("div"); f.className="field";
      f.innerHTML = `
        <label for="f-${p.key}">${p.emoji} ${escapeHtml(p.name)}${unit?` <span class="muted">(${unit})</span>`:""} ${p.optional?'<span class="optional-tag">optional</span>':''}</label>
        <input type="number" inputmode="decimal" step="${p.step}" min="0" id="f-${p.key}" name="${p.key}" />
        <small class="hint">${escapeHtml(p.hint)}</small>
        <small class="err" data-err="${p.key}"></small>`;
      wrap.appendChild(f);
    });
    // water change field
    const wc=document.createElement("div"); wc.className="field";
    wc.innerHTML = `
      <label for="f-wc">💧 Water change <span class="muted">(% changed, optional)</span></label>
      <input type="number" inputmode="decimal" step="1" min="0" max="100" id="f-wc" name="waterChange" />
      <small class="hint">how much water you swapped for fresh, if any</small>
      <small class="err" data-err="waterChange"></small>`;
    wrap.appendChild(wc);
  }

  function resetForm(){
    $("#testForm").reset();
    $("#f-date").value = new Date().toISOString().slice(0,10);
    editingId = null;
    $("#cancelEdit").hidden = true;
    $("#add-title").textContent = "💧 Add a Water Test";
    $$("#testForm .err").forEach(e=>e.textContent="");
    $$("#testForm .invalid").forEach(e=>e.classList.remove("invalid"));
  }

  function loadIntoForm(test){
    editingId = test.id;
    $("#f-date").value = test.date;
    $("#f-tester").value = test.tester;
    PARAMS.forEach(p=>{
      let v = test[p.key];
      if (p.key==="temp" && v!=null) v = round(tempConvert(v, state.settings.tempUnit),1);
      $("#f-"+p.key).value = (v==null?"":v);
    });
    $("#f-wc").value = test.waterChange==null ? "" : test.waterChange;
    $("#f-notes").value = test.notes||"";
    $("#cancelEdit").hidden = false;
    $("#add-title").textContent = "✏️ Edit Water Test";
    navTo("add");
  }

  function validateForm(data){
    const errs = {};
    if (!data.date) errs.date = "Please pick a date.";
    else if (data.date > new Date().toISOString().slice(0,10)) errs.date = "That date is in the future!";
    const bounds = { ph:[0,14], phHigh:[0,14], temp:[0,99], waterChange:[0,100] };
    Object.keys(data.values).forEach(k=>{
      const v = data.values[k];
      if (v==="" || v==null) return;
      if (isNaN(Number(v))) errs[k] = "Please type a number.";
      else if (Number(v) < 0) errs[k] = "Can't be less than 0.";
      else if (bounds[k] && (Number(v)<bounds[k][0] || Number(v)>bounds[k][1])) errs[k] = `Should be ${bounds[k][0]}–${bounds[k][1]}.`;
    });
    if (data.wc!=="" && data.wc!=null){
      if (isNaN(Number(data.wc))) errs.waterChange="Please type a number.";
      else if (Number(data.wc)<0 || Number(data.wc)>100) errs.waterChange="Should be 0–100.";
    }
    return errs;
  }

  $("#testForm").addEventListener("submit", e=>{
    e.preventDefault();
    $$("#testForm .err").forEach(el=>el.textContent="");
    $$("#testForm .invalid").forEach(el=>el.classList.remove("invalid"));

    const values = {};
    PARAMS.forEach(p=> values[p.key] = $("#f-"+p.key).value.trim());
    const data = { date:$("#f-date").value, tester:$("#f-tester").value, wc:$("#f-wc").value.trim(), notes:$("#f-notes").value.trim(), values };

    const errs = validateForm(data);
    if (Object.keys(errs).length){
      Object.entries(errs).forEach(([k,msg])=>{
        const errEl = $(`[data-err="${k}"]`); if(errEl) errEl.textContent = msg;
        const inp = $("#f-"+(k==="waterChange"?"wc":k)); if(inp) inp.classList.add("invalid");
      });
      showToast("Please fix the highlighted fields 🍃", true);
      const firstErr = $("#testForm .invalid"); if(firstErr) firstErr.focus();
      return;
    }

    // build record (store temp in C internally)
    const rec = { id: editingId || uid(), date:data.date, tester:data.tester, notes:data.notes };
    PARAMS.forEach(p=>{
      let v = values[p.key];
      if (v===""){ rec[p.key]=null; return; }
      v = Number(v);
      if (p.key==="temp" && state.settings.tempUnit==="F") v = (v-32)*5/9;
      rec[p.key] = round(v,4);
    });
    rec.waterChange = data.wc==="" ? null : Number(data.wc);

    if (editingId){
      const i = state.tests.findIndex(t=>t.id===editingId);
      if (i>=0) state.tests[i] = rec;
      showToast("Test updated 🌿");
    } else {
      state.tests.push(rec);
      playConfirm();
    }
    persist();
    resetForm();
    navTo("dashboard");
  });

  $("#cancelEdit").addEventListener("click", ()=>{ resetForm(); navTo("journal"); });

  /* ---- confirmation animation ---- */
  function playConfirm(){
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      showToast("Test saved! 🌿"); return;
    }
    const layer = $("#confirmLayer");
    const leaf = document.createElement("div");
    leaf.className="leaf-fly"; leaf.textContent="🍃";
    leaf.style.top = (20+Math.random()*30)+"vh";
    layer.appendChild(leaf);
    const pop = document.createElement("div");
    pop.className="spirit-pop";
    pop.innerHTML = `<div class="big">🌳👍</div><strong>Test saved!</strong><span>The forest spirit is happy.</span>`;
    layer.appendChild(pop);
    setTimeout(()=>{ leaf.remove(); pop.remove(); }, 2500);
  }

  /* ============================================================
     TRENDS
     ============================================================ */
  let trendRange = "30";
  let trendParams = new Set(["ph","ammonia","nitrite","nitrate","temp"]);

  function buildParamFilters(){
    const wrap = $("#paramFilters");
    wrap.innerHTML = "";
    PARAMS.forEach(p=>{
      const b=document.createElement("button");
      b.className="chip"+(trendParams.has(p.key)?" is-active":"");
      b.dataset.param=p.key;
      b.textContent = p.emoji+" "+p.name.replace(/ \(.*\)/,"");
      b.setAttribute("aria-pressed", trendParams.has(p.key));
      b.addEventListener("click", ()=>{
        if (trendParams.has(p.key)) trendParams.delete(p.key); else trendParams.add(p.key);
        if (trendParams.size===0) trendParams.add(p.key); // keep ≥1
        renderTrends();
      });
      wrap.appendChild(b);
    });
  }

  $("#rangeFilters").addEventListener("click", e=>{
    const b=e.target.closest(".chip"); if(!b)return;
    trendRange = b.dataset.range;
    renderTrends();
  });

  function filteredTests(){
    const all = sortedTests();
    if (trendRange==="all") return all;
    const days = Number(trendRange);
    const cut = new Date(); cut.setDate(cut.getDate()-days);
    const cutStr = cut.toISOString().slice(0,10);
    return all.filter(t=>t.date>=cutStr);
  }

  function renderTrends(){
    buildParamFilters();
    $$("#rangeFilters .chip").forEach(c=>c.classList.toggle("is-active", c.dataset.range===trendRange));
    const wrap = $("#chartsWrap");
    wrap.innerHTML = "";
    const tests = filteredTests();
    $("#trendsEmpty").hidden = state.tests.length>0;
    if (state.tests.length===0){ return; }

    PARAMS.filter(p=>trendParams.has(p.key)).forEach(p=>{
      const card = document.createElement("div"); card.className="chart-card";
      const unit = p.key==="temp" ? ("°"+state.settings.tempUnit) : p.unit;
      const pts = tests.filter(t=>t[p.key]!=null && t[p.key]!=="").map(t=>({
        date:t.date,
        value: p.key==="temp" ? round(tempConvert(Number(t[p.key]),state.settings.tempUnit),1) : Number(t[p.key])
      }));
      card.innerHTML = `<div class="chart-head"><h3>${p.emoji} ${escapeHtml(p.name)}</h3><span class="unit">${unit||""}</span></div>`;
      card.insertAdjacentHTML("beforeend", drawChart(p, pts, unit));
      card.insertAdjacentHTML("beforeend", miniTable(p, pts, unit));
      wrap.appendChild(card);
    });
  }

  function drawChart(p, pts, unit){
    const W=640, H=240, padL=46, padR=16, padT=18, padB=34;
    if (pts.length===0){
      return `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="No data for ${escapeHtml(p.name)}"><text x="${W/2}" y="${H/2}" text-anchor="middle" fill="#7a8870" font-family="Quicksand" font-size="16">No readings in this range</text></svg>`;
    }
    // target band (convert temp)
    let tgt = state.settings.targets[p.key];
    let lo=tgt?tgt[0]:null, hi=tgt?tgt[1]:null;
    if (p.key==="temp"){ if(lo!=null)lo=tempConvert(lo,state.settings.tempUnit); if(hi!=null)hi=tempConvert(hi,state.settings.tempUnit); }

    const vals = pts.map(d=>d.value);
    let minV = Math.min(...vals, lo!=null?lo:Infinity, hi!=null?hi:Infinity);
    let maxV = Math.max(...vals, lo!=null?lo:-Infinity, hi!=null?hi:-Infinity);
    if (!isFinite(minV)) minV=Math.min(...vals);
    if (!isFinite(maxV)) maxV=Math.max(...vals);
    if (minV===maxV){ minV-=1; maxV+=1; }
    const pad=(maxV-minV)*0.12; minV-=pad; maxV+=pad;
    if (minV<0 && Math.min(...vals)>=0 && (lo==null||lo>=0)) minV=0;

    const x = i => padL + (pts.length===1? (W-padL-padR)/2 : i*(W-padL-padR)/(pts.length-1));
    const y = v => padT + (H-padT-padB) * (1 - (v-minV)/(maxV-minV));

    let svg = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of ${escapeHtml(p.name)} over time">`;
    // gridlines + y labels
    for (let i=0;i<=4;i++){
      const v = minV + (maxV-minV)*i/4;
      const yy = y(v);
      svg += `<line x1="${padL}" y1="${yy}" x2="${W-padR}" y2="${yy}" stroke="#e8dcc0" stroke-width="1"/>`;
      svg += `<text x="${padL-6}" y="${yy+4}" text-anchor="end" font-size="11" fill="#7a8870" font-family="Quicksand">${round(v,1)}</text>`;
    }
    // target band
    if (lo!=null || hi!=null){
      const top = y(hi!=null?hi:maxV);
      const bot = y(lo!=null?lo:minV);
      svg += `<rect x="${padL}" y="${Math.min(top,bot)}" width="${W-padL-padR}" height="${Math.abs(bot-top)}" fill="#9ccb8e" opacity="0.25"/>`;
      if (hi!=null) svg += `<line x1="${padL}" y1="${y(hi)}" x2="${W-padR}" y2="${y(hi)}" stroke="#5c8a3c" stroke-dasharray="5 4" stroke-width="1.5"/>`;
      if (lo!=null && !(lo===hi)) svg += `<line x1="${padL}" y1="${y(lo)}" x2="${W-padR}" y2="${y(lo)}" stroke="#5c8a3c" stroke-dasharray="5 4" stroke-width="1.5"/>`;
    }
    // line
    const path = pts.map((d,i)=> (i?"L":"M")+x(i).toFixed(1)+" "+y(d.value).toFixed(1)).join(" ");
    svg += `<path d="${path}" fill="none" stroke="#3f8e90" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    // points + out-of-range markers
    pts.forEach((d,i)=>{
      const out = statusFor(p.key, p.key==="temp" ? (state.settings.tempUnit==="F"?(d.value-32)*5/9:d.value) : d.value);
      const bad = out==="bad" || out==="warn";
      svg += `<circle cx="${x(i)}" cy="${y(d.value)}" r="${bad?6:4.5}" fill="${bad?'#c1502e':'#3f8e90'}" stroke="#fff" stroke-width="2"/>`;
      if (bad){ svg += `<text x="${x(i)}" y="${y(d.value)-11}" text-anchor="middle" font-size="13" fill="#c1502e">⚠️</text>`; }
      // x labels (thin out if many)
      if (pts.length<=8 || i%Math.ceil(pts.length/6)===0 || i===pts.length-1){
        svg += `<text x="${x(i)}" y="${H-12}" text-anchor="middle" font-size="10" fill="#7a8870" font-family="Quicksand">${shortDate(d.date)}</text>`;
      }
    });
    svg += `</svg>`;
    return svg;
  }

  function miniTable(p, pts, unit){
    if (pts.length===0) return "";
    const rows = [...pts].reverse().map(d=>{
      const out = statusFor(p.key, p.key==="temp" ? (state.settings.tempUnit==="F"?(d.value-32)*5/9:d.value) : d.value);
      const flag = out==="bad"?'<span class="flag">⚠️ out of range</span>':out==="warn"?'<span class="flag">👀 watch</span>':out==="ok"?'<span class="flag">✓ ok</span>':'';
      return `<tr><td>${shortDate(d.date)}</td><td class="${out==='bad'?'out':''}">${d.value}${unit?" "+unit:""}</td><td>${flag}</td></tr>`;
    }).join("");
    return `<table class="mini-table"><thead><tr><th>Date</th><th>Reading</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  /* ============================================================
     JOURNAL
     ============================================================ */
  function renderJournal(){
    // milestones
    const mWrap = $("#milestones");
    mWrap.innerHTML = "";
    MILESTONES.forEach(m=>{
      const date = state.milestones[m.key];
      const b=document.createElement("button");
      b.className="milestone"+(date?" done":"");
      b.innerHTML = `<span class="m-emoji">${m.emoji}</span><span><span class="m-name">${escapeHtml(m.name)}</span><span class="m-date">${date?("✓ "+shortDate(date)):"Tap to mark done"}</span></span>`;
      b.addEventListener("click", ()=>toggleMilestone(m));
      mWrap.appendChild(b);
    });

    // entries
    const list = $("#journalList");
    list.innerHTML = "";
    const tests = sortedTests().reverse();
    $("#journalEmpty").hidden = tests.length>0;
    tests.forEach(t=>{
      const overall = overallStatus(t);
      const sm = STATUS_META[overall];
      const pills = PARAMS.filter(p=>t[p.key]!=null && t[p.key]!=="").map(p=>{
        let v=t[p.key], unit=p.unit;
        if (p.key==="temp"){ const ft=fmtTemp(v); v=ft.v; unit=ft.unit; }
        const st = statusFor(p.key, t[p.key]);
        return `<span class="je-pill ${st==='bad'||st==='warn'?'out':''}">${p.emoji} ${escapeHtml(p.name.replace(/ \(.*\)/,''))}: ${v}${unit?(p.key==='temp'?unit:' '+unit):''}</span>`;
      }).join("");
      const wc = t.waterChange!=null ? `<div class="je-meta">💧 Water change: <strong>${t.waterChange}%</strong></div>` : "";
      const el=document.createElement("div");
      el.className="journal-entry "+overall;
      el.innerHTML = `
        <div class="je-top">
          <span class="je-date">${fmtDate(t.date)}</span>
          <span class="je-tester">🧒 ${escapeHtml(t.tester)}</span>
          <span class="je-status ${overall}">${sm.icon} ${sm.short}</span>
          <span class="je-actions">
            <button class="icon-btn" title="Edit" aria-label="Edit this entry" data-edit="${t.id}">✏️</button>
            <button class="icon-btn" title="Delete" aria-label="Delete this entry" data-del="${t.id}">🗑️</button>
          </span>
        </div>
        <div class="je-readings">${pills||'<span class="muted">No readings recorded</span>'}</div>
        ${wc}
        ${t.notes?`<div class="je-notes">📝 “${escapeHtml(t.notes)}”</div>`:""}`;
      list.appendChild(el);
    });

    list.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>{
      const t=state.tests.find(x=>x.id===b.dataset.edit); if(t) loadIntoForm(t);
    }));
    list.querySelectorAll("[data-del]").forEach(b=>b.addEventListener("click",()=>{
      if (confirm("Delete this test entry? This cannot be undone.")){
        state.tests = state.tests.filter(x=>x.id!==b.dataset.del);
        persist(); renderJournal(); showToast("Entry deleted 🍂");
      }
    }));
  }

  function toggleMilestone(m){
    if (state.milestones[m.key]){
      if (confirm(`Un-mark "${m.name}"?`)) delete state.milestones[m.key];
    } else {
      state.milestones[m.key] = new Date().toISOString().slice(0,10);
      showToast(m.emoji+" "+m.name+" — milestone reached!");
    }
    persist(); renderJournal();
  }

  /* ============================================================
     SETTINGS
     ============================================================ */
  function renderSettings(){
    // profile active
    $$("#profileRow .profile-btn").forEach(b=>b.classList.toggle("is-active", b.dataset.profile===state.settings.profile));
    // temp unit
    $$("[data-unit]").forEach(b=>b.classList.toggle("is-active", b.dataset.unit===state.settings.tempUnit));
    // targets table
    const tbl = $("#targetsTable");
    tbl.innerHTML = `<div class="target-row"><span class="t-head">Measurement</span><span class="t-head">Safe low</span><span class="t-head">Safe high</span></div>`;
    PARAMS.forEach(p=>{
      const t = state.settings.targets[p.key] || [null,null];
      let lo=t[0], hi=t[1];
      const unit = p.key==="temp" ? ("°"+state.settings.tempUnit) : p.unit;
      if (p.key==="temp"){ if(lo!=null)lo=round(tempConvert(lo,state.settings.tempUnit),1); if(hi!=null)hi=round(tempConvert(hi,state.settings.tempUnit),1); }
      const zeroNote = (p.key==="ammonia"||p.key==="nitrite") ? '<small>established tanks want 0 ppm</small>' : (unit?`<small>${unit}</small>`:"");
      const row=document.createElement("div"); row.className="target-row";
      row.innerHTML = `
        <span class="t-name">${p.emoji} ${escapeHtml(p.name)} ${zeroNote}</span>
        <input type="number" step="${p.step}" inputmode="decimal" aria-label="${escapeHtml(p.name)} safe low" data-tk="${p.key}" data-ti="0" value="${lo==null?'':lo}" placeholder="–"/>
        <input type="number" step="${p.step}" inputmode="decimal" aria-label="${escapeHtml(p.name)} safe high" data-tk="${p.key}" data-ti="1" value="${hi==null?'':hi}" placeholder="–"/>`;
      tbl.appendChild(row);
    });
    tbl.querySelectorAll("input").forEach(inp=>inp.addEventListener("change",onTargetEdit));
  }

  function onTargetEdit(e){
    const k=e.target.dataset.tk, i=Number(e.target.dataset.ti);
    let v = e.target.value==="" ? null : Number(e.target.value);
    if (v!=null && isNaN(v)){ showToast("Please type a number",true); return; }
    if (v!=null && k==="temp" && state.settings.tempUnit==="F") v=(v-32)*5/9; // store C
    if (!state.settings.targets[k]) state.settings.targets[k]=[null,null];
    state.settings.targets[k][i]= v==null?null:round(v,4);
    state.settings.profile = "custom";
    persist();
    $$("#profileRow .profile-btn").forEach(b=>b.classList.toggle("is-active", b.dataset.profile==="custom"));
    showToast("Target saved 🌿");
  }

  $("#profileRow").addEventListener("click", e=>{
    const b=e.target.closest(".profile-btn"); if(!b)return;
    const prof=b.dataset.profile;
    if (prof==="custom"){ state.settings.profile="custom"; persist(); renderSettings(); return; }
    if (!confirm(`Load "${b.querySelector('strong').textContent}" target ranges? This replaces your current targets.`)) return;
    state.settings.targets = clone(PROFILES[prof]);
    state.settings.profile = prof;
    persist(); renderSettings(); showToast("Profile loaded 🌿");
  });

  document.addEventListener("click", e=>{
    const u=e.target.closest("[data-unit]"); if(!u)return;
    state.settings.tempUnit = u.dataset.unit;
    persist(); renderSettings(); buildFormFields();
    showToast("Temperature now in °"+u.dataset.unit);
  });

  /* ---- Data export / import / reset ---- */
  $("#exportJson").addEventListener("click", ()=>{
    const blob = { exportedAt:new Date().toISOString(), tests:state.tests, settings:state.settings, milestones:state.milestones };
    download("aquarium-log.json", JSON.stringify(blob,null,2), "application/json");
  });
  $("#exportCsv").addEventListener("click", ()=>{
    const cols = ["date","tester","ph","phHigh","ammonia","nitrite","nitrate","temp","gh","kh","tds","waterChange","notes"];
    const head = cols.join(",");
    const rows = sortedTests().map(t=> cols.map(c=>csvCell(t[c])).join(","));
    download("aquarium-log.csv", [head,...rows].join("\n"), "text/csv");
  });
  function csvCell(v){ if(v==null)return ""; const s=String(v); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; }
  function download(name, content, type){
    const blob=new Blob([content],{type});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href);
    showToast("Downloaded "+name+" ⬇️");
  }

  $("#importBtn").addEventListener("click", ()=> $("#importFile").click());
  $("#importFile").addEventListener("change", e=>{
    const file=e.target.files[0]; if(!file)return;
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        if (file.name.toLowerCase().endsWith(".json")){
          const data=JSON.parse(reader.result);
          if (data.tests) state.tests = data.tests;
          if (data.settings) state.settings = Object.assign(state.settings, data.settings);
          if (data.milestones) state.milestones = data.milestones;
        } else {
          state.tests = parseCsv(reader.result);
        }
        persist(); renderSettings(); showToast("Imported "+state.tests.length+" tests 🌿");
        navTo("dashboard");
      }catch(err){ showToast("Sorry, that file could not be read 😕", true); }
    };
    reader.readAsText(file);
    e.target.value="";
  });
  function parseCsv(text){
    const lines = text.trim().split(/\r?\n/);
    const head = splitCsvLine(lines[0]);
    return lines.slice(1).filter(l=>l.trim()).map(line=>{
      const cells = splitCsvLine(line);
      const o={ id:uid() };
      head.forEach((h,i)=>{
        let v=cells[i];
        if (h==="date"||h==="tester"||h==="notes") o[h]=v||"";
        else o[h] = (v===""||v==null)?null:Number(v);
      });
      return o;
    });
  }
  function splitCsvLine(line){
    const out=[]; let cur=""; let q=false;
    for(let i=0;i<line.length;i++){ const c=line[i];
      if(q){ if(c==='"'){ if(line[i+1]==='"'){cur+='"';i++;} else q=false; } else cur+=c; }
      else { if(c===','){out.push(cur);cur="";} else if(c==='"')q=true; else cur+=c; }
    }
    out.push(cur); return out;
  }

  $("#resetDemo").addEventListener("click", ()=>{
    if (!confirm("Replace everything with the example demo data?")) return;
    seedDemo(false); showToast("Demo data restored 🌿"); navTo("dashboard");
  });
  $("#resetAll").addEventListener("click", ()=>{
    if (!confirm("Delete ALL your saved tests, journal and targets? This cannot be undone.")) return;
    if (!confirm("Are you really sure? Everything in this browser will be erased.")) return;
    state.tests=[]; state.milestones={};
    state.settings={ targets:clone(PROFILES.tropical), profile:"tropical", tempUnit:state.settings.tempUnit };
    [LS.tests,LS.settings,LS.milestones].forEach(k=>localStorage.removeItem(k));
    localStorage.removeItem(LS.seeded);
    persist();
    showToast("All data cleared 🍃");
    renderSettings(); navTo("dashboard");
  });

  /* ---------- toast ---------- */
  let toastTimer;
  function showToast(msg, bad){
    const t=$("#toast"); t.textContent=msg; t.hidden=false;
    t.className="toast"+(bad?" bad":"");
    requestAnimationFrame(()=>t.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{ t.classList.remove("show"); setTimeout(()=>t.hidden=true,350); },2600);
  }

  function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  /* ---------- particles ---------- */
  function makeParticles(){
    const wrap=$(".particles");
    for(let i=0;i<16;i++){
      const s=document.createElement("span");
      s.style.left=Math.random()*100+"vw";
      const dur=14+Math.random()*16;
      s.style.animationDuration=dur+"s";
      s.style.animationDelay=(-Math.random()*dur)+"s";
      const sc=0.5+Math.random()*1.2;
      s.style.width=s.style.height=(6*sc)+"px";
      wrap.appendChild(s);
    }
  }

  /* ---------- boot ---------- */
  init();
  buildFormFields();
  resetForm();
  makeParticles();
  renderDashboard();

})();
