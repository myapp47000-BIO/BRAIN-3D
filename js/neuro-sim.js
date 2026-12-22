/* ==========================================================================
   ذاكرة ونسيان — محرّكات قسم تشريح الدماغ والأعصاب
   1) محاكاة الإحساس: مستقبل ← عصب ← مرحّل ← مهاد ← قشرة
   2) السيالة العصبية: محور عصبي + منحنى كمون الغشاء
   3) المشبك والنواقل: حويصلات، شق، مستقبلات، إعادة قبض
   4) خريطة التشريح: SVG تفاعلي + بطاقة معلومات
   كل الرسم على Canvas 2D خالص، دون مكتبات، ويحترم تقليل الحركة.
   ========================================================================== */
window.ZN = window.ZN || {};
(function () {
  "use strict";

  const I = ZN.i18n;
  const N = ZN.neuro;
  const T = (k) => N.T(k);
  const tr = (ar, fr) => I.t(ar, fr);
  const pick = (obj, base) => obj ? (I.lang === "fr" ? obj[base + "Fr"] : obj[base + "Ar"]) : "";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const DW = 900, DH = 440;
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const isRtl = () => I.lang !== "fr";
  // عزل اتجاهي (LRI…PDI) لعرض الأعداد الموقّعة بشكل صحيح داخل النص العربي
  const iso = (s) => "\u2066" + s + "\u2069";

  function reduceMotion() {
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (_) { return false; }
  }
  function isLight() {
    return document.documentElement.getAttribute("data-theme") === "light";
  }
  function palette() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n, f) => (cs.getPropertyValue(n) || "").trim() || f;
    return {
      ink: v("--ink", "#e9eef7"), soft: v("--ink-soft", "#c3cede"), muted: v("--muted", "#8fa1ba"),
      faint: v("--faint", "#64748b"), line: v("--line", "rgba(160,185,220,.2)"),
      lineStrong: v("--line-strong", "rgba(160,185,220,.35)"), panel: v("--panel", "#0c1728"),
      panel2: v("--panel-2", "#101f35"), panel3: v("--panel-3", "#142641"),
      gold: v("--gold", "#d9b370"), gold2: v("--gold-2", "#f1d9a4"), teal: v("--teal", "#5fd6c6"),
      rose: v("--rose", "#e69090"), violet: v("--violet", "#a99bff"), blue: v("--blue", "#7fb3ff"),
      ok: v("--ok", "#7ed6a5"), danger: v("--danger", "#ef8a8a"), light: isLight()
    };
  }
  // خلط لون سداسي مع الشفافية
  function rgba(hex, a) {
    const h = String(hex || "#5fd6c6").replace("#", "");
    const n = h.length === 3 ? h.split("").map(c => c + c).join("") : h;
    const r = parseInt(n.slice(0, 2), 16) || 0, g = parseInt(n.slice(2, 4), 16) || 0, b = parseInt(n.slice(4, 6), 16) || 0;
    return "rgba(" + r + "," + g + "," + b + "," + a + ")";
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  // لفّ نص إلى سطور محدودة العرض
  function wrapLines(ctx, text, maxW, maxLines) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = "";
    for (const w of words) {
      const test = cur ? cur + " " + w : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
        if (maxLines && lines.length >= maxLines - 1) break;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      lines.length = maxLines;
      lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "") + "…";
    }
    return lines;
  }
  function font(weight, size, display) {
    return (weight || 500) + " " + size + "px " + (display ? '"Segoe UI", Tahoma, sans-serif' : '"Segoe UI", Tahoma, "Noto Sans Arabic", sans-serif');
  }

  /* ==========================================================================
     بناء هيكل القسم (التبويبات + اللوحات + الخريطة + البطاقات)
     ========================================================================== */
  function mapInfoHtml(part) {
    if (!part) {
      return `<div class="map-empty">
        <strong>${esc(tr("خريطة التشريح", "Carte d'anatomie"))}</strong>
        <p class="small muted">${esc(T("mapHint"))}</p>
        <p class="small muted">${esc(T("mapLead"))}</p>
      </div>`;
    }
    const name = I.lang === "fr" ? part.fr : part.ar;
    const desc = pick(part, "desc");
    const fns = (I.lang === "fr" ? part.fnFr : part.fnAr) || [];
    const clinic = pick(part, "clinic");
    return `<div class="map-info-head">
        <span class="swatch" style="background:${part.color}"></span>
        <h3>${esc(name)}</h3>
      </div>
      <p class="small muted">${esc(desc)}</p>
      <div class="ctrl-label">${esc(T("partFns"))}</div>
      <ul class="map-fn">${fns.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
      <div class="callout teal" style="margin-bottom:0"><b>${esc(T("partClinic"))}:</b> ${esc(clinic)}</div>`;
  }

  function svgMap() {
    const name = (id) => { const p = N.parts.find(x => x.id === id); return p ? (I.lang === "fr" ? p.fr : p.ar) : id; };
    const col = (id) => { const p = N.parts.find(x => x.id === id); return p ? p.color : "#5fd6c6"; };
    const part = (id, d) => `<path class="map-part" data-part="${id}" d="${d}" fill="${col(id)}" stroke="${col(id)}" tabindex="0" role="button" aria-label="${esc(name(id))}"><title>${esc(name(id))}</title></path>`;
    const nerves = [
      "M438 392 C500 386 520 356 560 356 C600 356 620 332 676 334",
      "M520 366 C536 384 548 404 572 414",
      "M436 424 C500 430 540 440 600 436 C640 434 668 424 706 424",
      "M560 356 C580 376 604 386 640 388",
      "M600 436 C612 448 628 452 646 456"
    ];
    const nerveGroup = `<g class="map-part map-nerve" data-part="peripheral" tabindex="0" role="button" aria-label="${esc(name("peripheral"))}">
      <title>${esc(name("peripheral"))}</title>
      ${nerves.map(d => `<path class="nerve-line" d="${d}" fill="none" stroke="${col("peripheral")}" stroke-width="4" stroke-linecap="round"/>`).join("")}
      ${nerves.map(d => `<path class="nerve-hit" d="${d}" fill="none" stroke="transparent" stroke-width="22" stroke-linecap="round"/>`).join("")}
      ${[[676, 334], [572, 414], [706, 424], [640, 388], [646, 456]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${col("peripheral")}"/>`).join("")}
    </g>`;
    return `<svg class="anat-svg" id="anatSvg" viewBox="0 0 760 470" role="img" aria-label="${esc(T("mapAria"))}" xmlns="http://www.w3.org/2000/svg">
      <g class="map-base-g" aria-hidden="true">
        <path class="map-base" d="M132 212 C118 150 160 78 244 58 C330 36 452 44 528 86 C590 118 622 170 612 222 C600 250 560 252 520 250 C520 286 500 322 466 330 C436 336 410 326 398 308 C340 302 282 284 250 248 C244 238 250 226 260 218 C212 224 162 228 132 212 Z"/>
      </g>
      ${part("frontal", "M132 212 C118 150 160 78 244 58 C280 49 310 46 334 48 C324 96 314 142 320 190 C282 200 210 222 132 212 Z")}
      ${part("parietal", "M334 48 C395 42 470 56 528 86 C556 100 574 114 584 124 C560 152 542 188 532 224 C484 232 422 208 360 194 C340 190 326 190 320 190 C314 142 324 96 334 48 Z")}
      ${part("occipital", "M584 124 C606 140 622 172 612 222 C592 236 560 236 532 224 C542 188 560 152 584 124 Z")}
      ${part("temporal", "M320 190 C360 194 422 208 470 228 C480 252 452 288 392 292 C342 294 286 280 252 250 C246 238 252 226 262 218 C282 206 300 196 320 190 Z")}
      ${part("cerebellum", "M494 266 C520 238 580 236 606 262 C620 286 608 318 580 328 C550 338 514 328 498 308 C490 294 488 278 494 266 Z")}
      ${part("brainstem", "M388 252 C384 290 392 330 398 374 L440 374 C440 334 448 292 454 254 C430 264 406 264 388 252 Z")}
      ${part("spinal", "M403 376 h34 a8 8 0 0 1 8 8 v62 a8 8 0 0 1 -8 8 h-34 a8 8 0 0 1 -8 -8 v-62 a8 8 0 0 1 8 -8 z")}
      ${nerveGroup}
      <g class="map-labels" aria-hidden="true">
        <text x="214" y="132" text-anchor="middle">${esc(name("frontal"))}</text>
        <text x="438" y="118" text-anchor="middle">${esc(name("parietal"))}</text>
        <text x="574" y="192" text-anchor="middle">${esc(name("occipital"))}</text>
        <text x="354" y="252" text-anchor="middle">${esc(name("temporal"))}</text>
        <text x="552" y="294" text-anchor="middle">${esc(name("cerebellum"))}</text>
        <text x="462" y="318" text-anchor="start">${esc(name("brainstem"))}</text>
        <text x="470" y="412" text-anchor="start">${esc(name("spinal"))}</text>
        <text x="730" y="394" text-anchor="${isRtl() ? "start" : "end"}">${esc(name("peripheral"))}</text>
      </g>
    </svg>`;
  }

  function cellsHtml() {
    const cards = N.cells.map(c => {
      let extra = "";
      if (c.nerves) {
        extra = `<ul class="nerve-list">${N.cranial.map(n => `<li><span class="nerve-num">${esc(n.n)}</span><span><b>${esc(I.lang === "fr" ? n.fr : n.ar)}</b><small>${esc(I.lang === "fr" ? n.fnFr : n.fnAr)}</small></span></li>`).join("")}</ul>`;
      } else if (c.segs) {
        extra = `<ul class="seg-list">${N.spinalSegs.map(s => `<li>${esc(I.lang === "fr" ? s.fr : s.ar)}</li>`).join("")}</ul>`;
      } else {
        const bl = (I.lang === "fr" ? c.bulletsFr : c.bulletsAr) || [];
        extra = `<ul class="cell-bullets">${bl.map(b => `<li>${esc(b)}</li>`).join("")}</ul>`;
      }
      return `<article class="card cell-card" data-cell="${c.id}">
        <div class="card-top"><div class="card-ico">${c.icon}</div></div>
        <h3>${esc(I.lang === "fr" ? c.fr : c.ar)}</h3>
        <p class="small muted">${esc(I.lang === "fr" ? c.textFr : c.textAr)}</p>
        ${extra}
      </article>`;
    }).join("");
    return `<section class="mt3">
      <header class="section-head">
        <div class="kicker">${esc(tr("أساسيات", "Bases"))}</div>
        <h2>${esc(T("cellsTitle"))}</h2>
        <p class="lead">${esc(T("cellsLead"))}</p>
      </header>
      <div class="grid g2 cell-grid">${cards}</div>
    </section>`;
  }

  function markup() {
    const st = N.stimuli;
    const tx = N.transmitters;
    const lng = I.lang;
    return `
    <div class="anat-tabs" role="tablist" aria-label="${esc(tr("نوافذ التشريح والمحاكاة", "Fenêtres d'anatomie et de simulation"))}">
      <button class="anat-tab active" type="button" role="tab" id="anatTabSense" aria-selected="true" aria-controls="anatPanelSense" data-anat-tab="sense"><span aria-hidden="true">✋</span> ${esc(T("tabSense"))}</button>
      <button class="anat-tab" type="button" role="tab" id="anatTabAp" aria-selected="false" aria-controls="anatPanelAp" data-anat-tab="ap"><span aria-hidden="true">⚡</span> ${esc(T("tabAp"))}</button>
      <button class="anat-tab" type="button" role="tab" id="anatTabSyn" aria-selected="false" aria-controls="anatPanelSyn" data-anat-tab="syn"><span aria-hidden="true">◉</span> ${esc(T("tabSyn"))}</button>
      <button class="anat-tab" type="button" role="tab" id="anatTabMap" aria-selected="false" aria-controls="anatPanelMap" data-anat-tab="map"><span aria-hidden="true">◈</span> ${esc(T("tabMap"))}</button>
    </div>

    <section class="anat-panel" id="anatPanelSense" role="tabpanel" aria-labelledby="anatTabSense" data-anat-panel="sense">
      <div class="anat-grid">
        <div class="card anat-stage">
          <div class="anat-canvas-wrap"><canvas id="senseCanvas" width="${DW}" height="${DH}" aria-label="${esc(tr("مخطط تفاعلي لمسار الإحساس من المستقبل إلى القشرة", "Schéma interactif du trajet sensitif du récepteur au cortex"))}"></canvas></div>
          <div class="anat-legend"><span><i style="background:var(--gold)"></i>${esc(T("legendReceptor"))}</span><span><i style="background:var(--teal)"></i>${esc(T("legendFlow"))}</span></div>
        </div>
        <aside class="anat-side">
          <div class="card anat-controls">
            <div class="ctrl-label">${esc(T("senseType"))}</div>
            <div class="seg-grid" id="senseTypes" role="group" aria-label="${esc(T("senseType"))}">
              ${st.map((s, i) => `<button type="button" class="seg-btn${i === 0 ? " active" : ""}" data-sense-type="${s.id}" aria-pressed="${i === 0 ? "true" : "false"}"><span class="seg-ico" aria-hidden="true">${s.icon}</span>${esc(lng === "fr" ? s.fr : s.ar)}</button>`).join("")}
            </div>
            <label class="ctrl-label" for="senseIntensity">${esc(T("intensity"))} <output id="senseIntensityOut" for="senseIntensity">${I.pct(55)}</output></label>
            <input type="range" id="senseIntensity" class="range" min="0" max="100" step="1" value="55">
            <div class="range-meta"><span>0</span><span id="senseThresholdLbl">${esc(T("senseThreshold"))}: ${I.pct(st[0].threshold)}</span><span>100%</span></div>
            <div class="toggle-row">
              <button class="seg-btn toggle-btn active" type="button" data-sense="myelin" aria-pressed="true">${esc(T("myelin"))}: <b id="senseMyelinLbl">${esc(T("myelinOk"))}</b></button>
              <button class="seg-btn toggle-btn" type="button" data-sense="anes" aria-pressed="false">${esc(T("anesthetic"))}: <b id="senseAnesLbl">${esc(T("off"))}</b></button>
            </div>
            <button class="btn btn-primary anat-fire" type="button" data-sense="fire"><span aria-hidden="true">⚡</span> ${esc(T("fire"))}</button>
          </div>
          <div class="card anat-read">
            <div class="ctrl-label">${esc(T("readings"))}</div>
            <dl class="read-grid">
              <div><dt>${esc(T("rdSpeed"))}</dt><dd id="senseSpeed">—</dd></div>
              <div><dt>${esc(T("rdLatency"))}</dt><dd id="senseLatency">—</dd></div>
              <div><dt>${esc(T("rdFreq"))}</dt><dd id="senseFreq">—</dd></div>
              <div><dt>${esc(T("rdPerception"))}</dt><dd id="sensePerception">—</dd></div>
            </dl>
            <p class="anat-status" id="senseStatus" role="status" aria-live="polite">${esc(T("stIdle"))}</p>
            <p class="anat-expl" id="senseExpl">${esc(lng === "fr" ? st[0].expl.fr : st[0].expl.ar)}</p>
          </div>
        </aside>
      </div>
    </section>

    <section class="anat-panel" id="anatPanelAp" role="tabpanel" aria-labelledby="anatTabAp" data-anat-panel="ap" hidden>
      <div class="anat-grid">
        <div class="card anat-stage">
          <div class="anat-canvas-wrap"><canvas id="apCanvas" width="${DW}" height="${DH}" aria-label="${esc(tr("مخطط المحور العصبي ومنحنى كمون الفعل", "Schéma de l'axone et courbe du potentiel d'action"))}"></canvas></div>
          <div class="anat-legend">
            <span><i style="background:var(--rose)"></i>${esc(T("apIn"))}</span>
            <span><i style="background:var(--blue)"></i>${esc(T("apOut"))}</span>
            <span><i style="background:var(--gold)"></i>${esc(T("apNode"))}</span>
          </div>
        </div>
        <aside class="anat-side">
          <div class="card anat-controls">
            <div class="ctrl-label">${esc(T("apMembrane"))}</div>
            <div class="seg-grid cols3" role="group" aria-label="${esc(T("apMembrane"))}">
              <button type="button" class="seg-btn active" data-ap-myelin="ok" aria-pressed="true">${esc(T("apMyelinOk"))}</button>
              <button type="button" class="seg-btn" data-ap-myelin="bad" aria-pressed="false">${esc(T("apMyelinBad"))}</button>
              <button type="button" class="seg-btn" data-ap-myelin="none" aria-pressed="false">${esc(T("apMyelinNone"))}</button>
            </div>
            <label class="ctrl-label" for="apIntensity">${esc(T("apStimulus"))} <output id="apIntensityOut" for="apIntensity">${I.pct(45)}</output></label>
            <input type="range" id="apIntensity" class="range" min="0" max="100" step="1" value="45">
            <div class="range-meta"><span>0</span><span>${esc(T("apThreshLbl"))}</span><span>100%</span></div>
            <div class="toggle-row">
              <button class="seg-btn toggle-btn" type="button" data-ap="repeat" aria-pressed="false">${esc(T("apRepeat"))}: <b id="apRepeatLbl">${esc(T("off"))}</b></button>
            </div>
            <button class="btn btn-primary anat-fire" type="button" data-ap="fire"><span aria-hidden="true">⚡</span> ${esc(T("fire"))}</button>
          </div>
          <div class="card anat-read">
            <div class="ctrl-label">${esc(T("readings"))}</div>
            <dl class="read-grid">
              <div><dt>${esc(T("apRdPeak"))}</dt><dd id="apPeak">—</dd></div>
              <div><dt>${esc(T("apRdBand"))}</dt><dd id="apBand">—</dd></div>
              <div><dt>${esc(T("apRdSpeed"))}</dt><dd id="apSpeed">—</dd></div>
              <div><dt>${esc(T("apRdMode"))}</dt><dd id="apMode">—</dd></div>
              <div><dt>${esc(T("apRdRefractory"))}</dt><dd id="apRefr">—</dd></div>
            </dl>
            <p class="anat-status" id="apStatus" role="status" aria-live="polite">${esc(T("apStateWait"))}</p>
            <p class="anat-expl">${esc(T("apRefractoryTxt"))}</p>
            <p class="anat-expl">${esc(T("apMyelinTxt"))}</p>
          </div>
        </aside>
      </div>
    </section>

    <section class="anat-panel" id="anatPanelSyn" role="tabpanel" aria-labelledby="anatTabSyn" data-anat-panel="syn" hidden>
      <div class="anat-grid">
        <div class="card anat-stage">
          <div class="anat-canvas-wrap"><canvas id="synCanvas" width="${DW}" height="${DH}" aria-label="${esc(tr("مخطط المشبك والنواقل العصبية", "Schéma de la synapse et des neurotransmetteurs"))}"></canvas></div>
          <div class="anat-legend">
            <span><i style="background:var(--gold)"></i>${esc(T("synVes"))}</span>
            <span><i style="background:var(--teal)"></i>${esc(T("synReceptorLbl"))}</span>
            <span><i style="background:var(--rose)"></i>${esc(T("synReuptakeLbl"))}</span>
          </div>
        </div>
        <aside class="anat-side">
          <div class="card anat-controls">
            <div class="ctrl-label">${esc(T("synType"))}</div>
            <div class="seg-grid" id="synTypes" role="group" aria-label="${esc(T("synType"))}">
              ${tx.map((t, i) => `<button type="button" class="seg-btn${i === 0 ? " active" : ""}" data-syn-type="${t.id}" aria-pressed="${i === 0 ? "true" : "false"}" style="--seg:${t.color}"><i class="seg-dot" style="background:${t.color}"></i>${esc(lng === "fr" ? t.fr : t.ar)}</button>`).join("")}
            </div>
            <div class="toggle-row col">
              <button class="seg-btn toggle-btn" type="button" data-syn="reuptake" aria-pressed="false">${esc(T("synReuptake"))}: <b>${esc(T("off"))}</b></button>
              <button class="seg-btn toggle-btn" type="button" data-syn="receptor" aria-pressed="false">${esc(T("synReceptorBlock"))}: <b>${esc(T("off"))}</b></button>
              <button class="seg-btn toggle-btn" type="button" data-syn="toxin" aria-pressed="false">${esc(T("synToxin"))}: <b>${esc(T("off"))}</b></button>
            </div>
            <button class="btn btn-primary anat-fire" type="button" data-syn="fire"><span aria-hidden="true">✦</span> ${esc(T("synFire"))}</button>
          </div>
          <div class="card anat-read">
            <div class="ctrl-label">${esc(T("readings"))}</div>
            <dl class="read-grid">
              <div><dt>${esc(T("synRdBand"))}</dt><dd id="synBand">—</dd></div>
              <div><dt>${esc(T("synRdEffect"))}</dt><dd id="synEffect">—</dd></div>
              <div><dt>${esc(T("synRdLevel"))}</dt><dd id="synLevel">—</dd></div>
            </dl>
            <p class="anat-status" id="synStatus" role="status" aria-live="polite">${esc(T("synIdle"))}</p>
            <p class="anat-expl"><b>${esc(T("synRdNote"))}:</b> <span id="synNote">${esc(lng === "fr" ? tx[0].noteFr : tx[0].noteAr)}</span></p>
          </div>
        </aside>
      </div>
    </section>

    <section class="anat-panel" id="anatPanelMap" role="tabpanel" aria-labelledby="anatTabMap" data-anat-panel="map" hidden>
      <div class="card anat-map-card">
        <div class="anat-map-head">
          <h2>${esc(T("mapTitle"))}</h2>
          <p class="small muted">${esc(T("mapLead"))}</p>
        </div>
        <div class="map-layout">
          <div class="map-stage">
            ${svgMap()}
            <div class="map-hint"><span aria-hidden="true">☝</span> ${esc(T("mapHint"))}</div>
          </div>
          <aside class="map-side">
            <div class="chip-row" id="mapParts" role="group" aria-label="${esc(T("partsLabel"))}">
              ${N.parts.map((p, i) => `<button type="button" class="chip${i === 0 ? " active" : ""}" data-part-chip="${p.id}" aria-pressed="${i === 0 ? "true" : "false"}"><i class="seg-dot" style="background:${p.color}"></i>${esc(lng === "fr" ? p.fr : p.ar)}</button>`).join("")}
            </div>
            <div class="card map-info" id="mapInfo" aria-live="polite">${mapInfoHtml(null)}</div>
          </aside>
        </div>
      </div>
      ${cellsHtml()}
    </section>

    <div class="callout rose mt3"><strong>${esc(tr("تنبيه:", "Remarque :"))}</strong> ${esc(T("disclaimer"))}</div>`;
  }

  /* ==========================================================================
     1) محاكاة الإحساس
     ========================================================================== */
  function senseEngine(root) {
    const canvas = root.querySelector("#senseCanvas");
    const ctx = canvas.getContext("2d");
    const el = (id) => root.querySelector("#" + id);
    const els = {
      type: el("senseTypes"), intensity: el("senseIntensity"), intOut: el("senseIntensityOut"),
      thresh: el("senseThresholdLbl"), myelin: root.querySelector('[data-sense="myelin"]'),
      anes: root.querySelector('[data-sense="anes"]'), fire: root.querySelector('[data-sense="fire"]'),
      myelinLbl: el("senseMyelinLbl"), anesLbl: el("senseAnesLbl"),
      speed: el("senseSpeed"), latency: el("senseLatency"), freq: el("senseFreq"),
      perception: el("sensePerception"), status: el("senseStatus"), expl: el("senseExpl")
    };
    let typeIdx = 0, intensity = 55, myelinOk = true, anes = false;
    let mode = "idle", t = 0, dur = 1700, bad = false;
    let raf = 0, lastTs = 0, active = true;
    let dpr = 1;

    function sizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(DW * dpr);
      canvas.height = Math.round(DH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const cur = () => N.stimuli[typeIdx];
    function fmt(v, d) {
      let s = d != null ? Number(v).toFixed(d) : String(Math.round(v * 10) / 10);
      if (s.indexOf(".") >= 0 && Number(s) === Math.round(Number(s))) s = String(Math.round(Number(s)));
      s = s.replace(".", I.lang === "fr" ? "," : "٫");
      return I.num(s);
    }
    function nodeXs() {
      const xs = [800, 635, 470, 305, 140];
      return isRtl() ? xs : xs.slice().reverse();
    }
    function updateControls() {
      els.intOut.textContent = I.pct(intensity);
      els.thresh.textContent = T("senseThreshold") + ": " + I.pct(cur().threshold);
      els.myelinLbl.textContent = myelinOk ? T("myelinOk") : T("myelinBad");
      els.myelin.classList.toggle("active", myelinOk);
      els.myelin.setAttribute("aria-pressed", myelinOk ? "true" : "false");
      els.anesLbl.textContent = anes ? T("on") : T("off");
      els.anes.classList.toggle("active", anes);
      els.anes.setAttribute("aria-pressed", anes ? "true" : "false");
      els.expl.textContent = I.lang === "fr" ? cur().expl.fr : cur().expl.ar;
    }
    function resetReadings() {
      els.speed.textContent = "—"; els.latency.textContent = "—";
      els.freq.textContent = "—"; els.perception.textContent = "—";
    }
    function idle() {
      mode = "idle"; t = 0; bad = false;
      resetReadings();
      els.status.textContent = T("stIdle");
      render();
    }
    function applyResult() {
      const s = cur();
      const moving = mode === "run" || mode === "done";
      if (mode === "below") {
        resetReadings();
        els.freq.textContent = I.num(0) + " " + T("unitHz");
        els.status.textContent = T("stBelow");
        return;
      }
      if (mode === "anes") {
        resetReadings();
        els.speed.textContent = I.num(0) + " " + T("unitMps");
        els.freq.textContent = I.num(0) + " " + T("unitHz");
        els.perception.textContent = "—";
        els.status.textContent = T("stAnes");
        return;
      }
      if (!moving) return;
      const sp = bad ? Math.max(0.8, s.speed * 0.25) : s.speed;
      const lat = bad ? s.latency * 4 : s.latency;
      els.speed.textContent = fmt(sp, sp < 10 ? 1 : 0) + " " + T("unitMps");
      els.latency.textContent = I.num(Math.round(lat)) + " " + T("unitMs");
      els.freq.textContent = I.num(5 + Math.round(intensity * 0.45)) + " " + T("unitHz");
      if (mode === "done") {
        els.perception.textContent = I.lang === "fr" ? s.sensation.fr : s.sensation.ar;
        els.status.textContent = bad ? T("stDemy") : T("stOk");
      } else {
        els.perception.textContent = tr("في الطريق إلى القشرة…", "En route vers le cortex…");
        els.status.textContent = bad ? T("stDemy") : T("stRun");
      }
    }
    function stopRaf() { if (raf) cancelAnimationFrame(raf); raf = 0; lastTs = 0; }

    function fire() {
      stopRaf();
      const s = cur();
      bad = !myelinOk;
      t = 0;
      if (intensity < s.threshold) { mode = "below"; applyResult(); render(); return; }
      if (anes) { mode = "anes"; applyResult(); render(); return; }
      if (reduceMotion()) { mode = "done"; t = 1; applyResult(); render(); return; }
      mode = "run";
      dur = bad ? 3600 : 1700;
      applyResult();
      render();
      raf = requestAnimationFrame(frame);
    }
    function frame(ts) {
      raf = 0;
      if (!active || mode !== "run") { lastTs = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(64, ts - lastTs);
      lastTs = ts;
      t = Math.min(1, t + dt / dur);
      if (t >= 1) { mode = "done"; applyResult(); render(); return; }
      applyResult();
      render();
      raf = requestAnimationFrame(frame);
    }

    function drawNodeGlyph(cx, cy, i, color, pal) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2; ctx.lineCap = "round";
      if (i === 0) {
        ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 13, -0.9, 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 13, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
      } else if (i === 1) {
        ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-5, 0); ctx.moveTo(-5, 0);
        ctx.quadraticCurveTo(0, -10, 5, 0); ctx.quadraticCurveTo(9, 9, 14, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(-5, 0, 3, 0, 6.3); ctx.fill();
      } else if (i === 2) {
        roundRect(ctx, -8, -15, 16, 30, 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-8, -5); ctx.lineTo(8, -5); ctx.moveTo(-8, 5); ctx.lineTo(8, 5); ctx.stroke();
      } else if (i === 3) {
        ctx.beginPath(); ctx.ellipse(0, 0, 15, 10, -0.3, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(3, 0, 6, 5, 0.2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(0, -2, 13, Math.PI, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-13, -2); ctx.quadraticCurveTo(-15, 10, -5, 12);
        ctx.quadraticCurveTo(0, 14, 0, 8); ctx.quadraticCurveTo(0, 14, 5, 12);
        ctx.quadraticCurveTo(15, 10, 13, -2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, 8); ctx.stroke();
      }
      ctx.restore();
    }

    function render() {
      const pal = palette();
      const s = cur();
      const color = s.color;
      const xs = nodeXs();
      const y = 170;
      ctx.clearRect(0, 0, DW, DH);

      // خلفية خفيفة
      const g = ctx.createRadialGradient(xs[2], y, 40, xs[2], y, 430);
      g.addColorStop(0, rgba(color, pal.light ? 0.10 : 0.13));
      g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, DW, DH);

      // عنوان علوي
      ctx.save();
      ctx.direction = isRtl() ? "rtl" : "ltr";
      ctx.textAlign = isRtl() ? "right" : "left";
      ctx.fillStyle = pal.faint;
      ctx.font = font(600, 13);
      const head = tr("المسار الحسي", "Voie sensitive") + " · " + (I.lang === "fr" ? s.fr : s.ar);
      ctx.fillText(head, isRtl() ? 862 : 38, 34);
      ctx.restore();

      // المسار بين العقد
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = pal.lineStrong;
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(xs[0], y); ctx.lineTo(xs[4], y); ctx.stroke();
      // ألياف الميلين على طول المسار
      for (let i = 0; i < 4; i++) {
        const a = Math.min(xs[i], xs[i + 1]) + 40, b = Math.max(xs[i], xs[i + 1]) - 40;
        if (myelinOk) {
          for (let k = 0; k < 3; k++) {
            const cx = lerp(a, b, (k + 0.5) / 3);
            roundRect(ctx, cx - 14, y - 8, 28, 16, 7);
            ctx.fillStyle = rgba(color, 0.22); ctx.fill();
            ctx.strokeStyle = rgba(color, 0.65); ctx.lineWidth = 1.5; ctx.stroke();
          }
        } else {
          // ميلين متضرر: فتات مقطّع
          ctx.setLineDash([10, 12]);
          ctx.strokeStyle = rgba(pal.rose, 0.7); ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(b, y); ctx.stroke();
          ctx.setLineDash([]);
          if (i === 1 || i === 2) {
            for (const f of [0.3, 0.62]) {
              const cx = lerp(a, b, f);
              ctx.strokeStyle = pal.rose; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(cx - 5, y - 13); ctx.lineTo(cx + 5, y - 3); ctx.moveTo(cx + 5, y - 13); ctx.lineTo(cx - 5, y - 3); ctx.stroke();
            }
          }
        }
      }
      ctx.restore();

      // العقد
      const pulseT = (mode === "run" || mode === "done") ? t : -1;
      for (let i = 0; i < 5; i++) {
        const cx = xs[i];
        const near = pulseT >= 0 && Math.abs(pulseT - i / 4) < 0.07;
        if (near) {
          ctx.beginPath(); ctx.arc(cx, y, 46, 0, Math.PI * 2);
          ctx.fillStyle = rgba(color, 0.16); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(cx, y, 32, 0, Math.PI * 2);
        ctx.fillStyle = pal.panel2; ctx.fill();
        ctx.strokeStyle = near ? pal.gold2 : color; ctx.lineWidth = near ? 3.5 : 2.2; ctx.stroke();
        drawNodeGlyph(cx, y, i, color, pal);

        // اسم العقدة
        ctx.save();
        ctx.direction = isRtl() ? "rtl" : "ltr";
        ctx.textAlign = "center"; ctx.fillStyle = near ? pal.gold2 : pal.soft;
        ctx.font = font(near ? 700 : 500, 13);
        const lines = wrapLines(ctx, (I.lang === "fr" ? s.nodes.fr : s.nodes.ar)[i], 156, 2);
        lines.forEach((ln, k) => ctx.fillText(ln, cx, y + 58 + k * 18));
        ctx.restore();

        // مؤشر الرقم
        ctx.beginPath(); ctx.arc(cx, y - 46, 11, 0, Math.PI * 2);
        ctx.fillStyle = pal.panel3; ctx.fill();
        ctx.strokeStyle = pal.line; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = pal.muted; ctx.font = font(700, 11); ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(I.num(i + 1), cx, y - 45.5);
        ctx.textBaseline = "alphabetic";
      }

      // المنبّه عند المستقبل
      if (mode === "below") {
        ctx.strokeStyle = pal.faint; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.arc(xs[0], y, 44, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = pal.muted; ctx.font = font(600, 13); ctx.textAlign = "center";
        ctx.fillText(T("belowThreshold"), xs[0], y - 66);
      } else if (mode === "anes") {
        // جدار حجب عند بداية العصب
        const bx = lerp(xs[0], xs[1], 0.36);
        ctx.strokeStyle = pal.rose; ctx.lineWidth = 4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(bx - 9, y - 18); ctx.lineTo(bx + 9, y + 18); ctx.moveTo(bx + 9, y - 18); ctx.lineTo(bx - 9, y + 18); ctx.stroke();
        ctx.fillStyle = pal.rose; ctx.font = font(700, 12); ctx.textAlign = "center";
        ctx.fillText("Na⁺", bx, y - 28);
        ctx.beginPath(); ctx.arc(xs[0], y, 13, 0, Math.PI * 2); ctx.fillStyle = rgba(color, 0.55); ctx.fill();
        ctx.fillStyle = pal.muted; ctx.font = font(500, 12.5); ctx.textAlign = "center";
        ctx.fillText(tr("محجوب", "Bloqué"), bx, y + 40);
      } else if (pulseT >= 0) {
        const dir = xs[4] - xs[0];
        const px = xs[0] + dir * t;
        const py = y + Math.sin(t * Math.PI * 8) * 3;
        // ذيل
        for (let k = 3; k >= 1; k--) {
          const tt = clamp(t - k * 0.018, 0, 1);
          ctx.beginPath(); ctx.arc(xs[0] + dir * tt, y, 10 - k * 2, 0, Math.PI * 2);
          ctx.fillStyle = rgba(color, 0.16 - k * 0.035); ctx.fill();
        }
        const glow = ctx.createRadialGradient(px, py, 1, px, py, 22);
        glow.addColorStop(0, rgba("#ffffff", 0.95));
        glow.addColorStop(0.35, rgba(color, 0.85));
        glow.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.fill();
        if (mode === "done") {
          ctx.strokeStyle = rgba(pal.gold2, 0.85); ctx.lineWidth = 2.5;
          for (let k = 0; k < 2; k++) {
            ctx.beginPath(); ctx.arc(xs[4], y, 40 + k * 11, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.fillStyle = pal.gold2; ctx.font = font(700, 13); ctx.textAlign = "center";
          const doneTxt = bad ? tr("وصل متأخرًا", "Arrivé en retard") : tr("وصل إلى القشرة", "Arrivé au cortex");
          ctx.fillText(doneTxt, xs[4], y - 62);
        }
      }

      // تذييل: نوع الليف
      ctx.save();
      ctx.direction = isRtl() ? "rtl" : "ltr";
      ctx.textAlign = isRtl() ? "right" : "left";
      ctx.fillStyle = pal.faint; ctx.font = font(500, 12.5);
      const foot = tr("المنبّه", "Stimulus") + ": " + I.pct(intensity) + " · " + T("myelin") + ": " + (myelinOk ? T("myelinOk") : T("myelinBad")) + " · " + T("anesthetic") + ": " + (anes ? T("on") : T("off"));
      ctx.fillText(foot, isRtl() ? 862 : 38, DH - 16);
      ctx.restore();
    }

    // الأحداث
    els.type.addEventListener("click", (e) => {
      const b = e.target.closest("[data-sense-type]");
      if (!b) return;
      typeIdx = Math.max(0, N.stimuli.findIndex(s => s.id === b.getAttribute("data-sense-type")));
      els.type.querySelectorAll(".seg-btn").forEach(x => { const on = x === b; x.classList.toggle("active", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      stopRaf(); updateControls(); idle();
    });
    els.intensity.addEventListener("input", () => {
      intensity = Number(els.intensity.value) || 0;
      els.intOut.textContent = I.pct(intensity);
      if (mode !== "idle") { stopRaf(); idle(); }
      else render();
    });
    els.myelin.addEventListener("click", () => {
      myelinOk = !myelinOk; stopRaf(); updateControls(); idle();
    });
    els.anes.addEventListener("click", () => {
      anes = !anes; stopRaf(); updateControls(); idle();
    });
    els.fire.addEventListener("click", fire);

    sizeCanvas();
    updateControls();
    render();

    return {
      refresh() { sizeCanvas(); render(); },
      setActive(on) {
        active = !!on;
        if (!active) { stopRaf(); }
        else if (mode === "run" && !raf) { lastTs = 0; raf = requestAnimationFrame(frame); }
      },
      destroy() { active = false; stopRaf(); }
    };
  }

  /* ==========================================================================
     2) السيالة العصبية (كمون الفعل على المحور)
     ========================================================================== */
  const AP_KEYS = [[0, -70], [0.45, -70], [0.95, -55], [1.85, 30], [2.15, 30], [3.8, -70], [5.2, -80], [6.0, -80], [8.6, -70], [9.2, -70]];
  function evalKeys(keys, d) {
    if (d <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (d <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i];
        return lerp(a[1], b[1], smooth(a[0], b[0], d));
      }
    }
    return keys[keys.length - 1][1];
  }
  function apEngine(root) {
    const canvas = root.querySelector("#apCanvas");
    const ctx = canvas.getContext("2d");
    const el = (id) => root.querySelector("#" + id);
    const els = {
      myelinBtns: Array.from(root.querySelectorAll("[data-ap-myelin]")),
      intensity: el("apIntensity"), intOut: el("apIntensityOut"),
      repeat: root.querySelector('[data-ap="repeat"]'), repeatLbl: el("apRepeatLbl"),
      fire: root.querySelector('[data-ap="fire"]'),
      peak: el("apPeak"), band: el("apBand"), speed: el("apSpeed"), mode: el("apMode"),
      refr: el("apRefr"), status: el("apStatus")
    };
    const THRESH = 30;
    const SPEED = { ok: 70, bad: 12, none: 1 };
    const MODE_TXT = { ok: "apModeSalt", bad: "apModeLeak", none: "apModeCont" };
    let myelin = "ok", intensity = 45, repeat = false;
    let events = [], simT = 0, endT = 0, running = false, mode = "idle", refrNotice = false;
    let raf = 0, lastTs = 0, active = true, dpr = 1;
    const SIM_RATE = 42; // مللي ثانية حقيقية لكل مللي ثانية محاكاة

    function sizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(DW * dpr); canvas.height = Math.round(DH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function stopRaf() { if (raf) cancelAnimationFrame(raf); raf = 0; lastTs = 0; running = false; }
    function clearAll() {
      stopRaf(); events = []; simT = 0; mode = "idle"; refrNotice = false;
      updateReadout(); render();
    }
    function updateControls() {
      els.intOut.textContent = I.pct(intensity);
      els.repeatLbl.textContent = repeat ? T("on") : T("off");
      els.repeat.classList.toggle("active", repeat);
      els.repeat.setAttribute("aria-pressed", repeat ? "true" : "false");
      els.myelinBtns.forEach(b => {
        const on = b.getAttribute("data-ap-myelin") === myelin;
        b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    function maxVolt() {
      let v = null;
      events.forEach(e => {
        if (e.type === "ap") v = v == null ? 30 : Math.max(v, 30);
        else { const p = -70 + e.g; v = v == null ? p : Math.max(v, p); }
      });
      return v;
    }
    function fmtSigned(v) {
      const s = (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);
      return (I.lang === "fr" ? s.replace(".", ",") : s);
    }
    function signedUnit(v, unit) {
      const raw = fmtSigned(v) + " " + unit;
      return I.lang === "fr" ? raw : iso(I.num(raw));
    }
    function updateReadout() {
      const hasAP = events.some(e => e.type === "ap");
      const hasAny = events.length > 0;
      const peak = maxVolt();
      if (peak == null) { els.peak.textContent = "—"; els.band.textContent = "—"; }
      else {
        const pk = peak > 0 ? 30 : Math.round(peak / 5) * 5;
        els.peak.textContent = signedUnit(pk, "mV");
        els.band.textContent = signedUnit(pk + 70, "mV");
      }
      els.speed.textContent = I.num(SPEED[myelin]) + " " + T("unitMps");
      els.mode.textContent = T(MODE_TXT[myelin]);
      els.refr.textContent = hasAP ? "≈ " + I.num(7) + " " + T("unitMs") : "—";
      let state;
      if (refrNotice) state = "apStateRefractory";
      else if (!hasAny) state = "apStateWait";
      else if (mode === "graded") state = "apStateGraded";
      else if (mode === "repeat") state = "apStateRepeat";
      else state = "apStateAP";
      els.status.textContent = T(state);
    }
    function inRefractory() {
      return events.some(e => e.type === "ap" && e.t0 - 0.6 <= simT && simT < e.t0 + 7);
    }
    function fire() {
      // بدء جلسة جديدة إذا انتهت الجلسة السابقة
      if (!running && (simT > 0 || events.length)) { events = []; simT = 0; }
      if (intensity < THRESH) {
        stopRaf();
        refrNotice = false;
        const g = lerp(-2, -13, intensity / (THRESH - 1));
        const ev = { t0: simT + 0.5, type: "graded", g };
        events = running ? events.concat([ev]) : [ev];
        mode = "graded";
        startRun();
        return;
      }
      if (inRefractory()) {
        refrNotice = true;
        updateReadout(); render();
        return;
      }
      refrNotice = false;
      const base = simT + 0.5;
      let fresh;
      if (repeat) {
        fresh = [0, 13, 26].map(d => ({ t0: base + d, type: "ap" }));
        mode = "repeat";
      } else {
        fresh = [{ t0: base, type: "ap" }];
        mode = "ap";
      }
      events = running ? events.concat(fresh) : fresh;
      startRun();
    }
    function startRun() {
      let last = 0;
      events.forEach(e => { last = Math.max(last, e.t0 + (e.type === "ap" ? 9.2 : 8.5)); });
      endT = Math.min(40, last + 2.5);
      if (reduceMotion()) {
        stopRaf(); simT = endT; running = false;
        updateReadout(); render();
        return;
      }
      running = true; lastTs = 0;
      updateReadout(); render();
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function frame(ts) {
      raf = 0;
      if (!active || !running) { lastTs = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(64, ts - lastTs); lastTs = ts;
      simT += dt / SIM_RATE;
      if (simT >= endT) {
        simT = endT; running = false; refrNotice = false;
        updateReadout(); render();
        return;
      }
      updateReadout(); render();
      raf = requestAnimationFrame(frame);
    }

    function voltAt(t) {
      let v = -70;
      for (const e of events) {
        const d = t - e.t0;
        if (d < 0) continue;
        if (e.type === "ap") {
          if (d <= 9.2) v += evalKeys(AP_KEYS, d) + 70;
        } else {
          const keys = [[0, -70], [0.4, -70], [1.8, -70 + e.g], [3.2, -70 + e.g * 0.92], [8.5, -70]];
          if (d <= 8.5) v += evalKeys(keys, d) + 70;
        }
      }
      return clamp(v, -95, 45);
    }

    function pulseX(q, nodes) {
      const n = nodes.length - 1;
      if (myelin === "ok") {
        const u = clamp(q, 0, 1) * n;
        const k = Math.min(n - 1, Math.floor(u)), f = u - k;
        const g = f < 0.3 ? 0 : smooth(0.3, 0.62, f);
        return lerp(nodes[k], nodes[k + 1], g);
      }
      if (myelin === "bad") {
        const u = clamp(q, 0, 1) * n;
        const k = Math.min(n - 1, Math.floor(u)), f = u - k;
        const g = 0.12 + 0.76 * f;
        return lerp(nodes[k], nodes[k + 1], g);
      }
      const x0 = nodes[0], x1 = nodes[n];
      return lerp(x0, x1, clamp(q, 0, 1));
    }

    function drawAxon(pal) {
      const rtl = isRtl();
      const startX = rtl ? 846 : 54, endX = rtl ? 54 : 846, y = 104;
      const NODES = 7;
      const nodes = [];
      for (let i = 0; i < NODES; i++) nodes.push(lerp(startX, endX, i / (NODES - 1)));
      const dir = Math.sign(endX - startX);
      const approx = 1;

      // جسم الخلية والتغصّنات
      ctx.save();
      ctx.strokeStyle = pal.lineStrong; ctx.lineWidth = 3; ctx.lineCap = "round";
      for (const [dx, dy] of [[-dir * 26, -26], [-dir * 34, 0], [-dir * 26, 26]]) {
        ctx.beginPath(); ctx.moveTo(startX + (-dir * 20), y + dy * 0.4); ctx.quadraticCurveTo(startX - dir * 26 + dx * 0.4, y + dy * 0.6, startX + dx, y + dy); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(startX, y, 25, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.gold, 0.2); ctx.fill();
      ctx.strokeStyle = pal.gold; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(startX + dir * -3, y - 2, 8, 0, Math.PI * 2);
      ctx.fillStyle = rgba(pal.gold, 0.55); ctx.fill();
      ctx.restore();

      // المحور الأساسي
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = myelin === "none" ? pal.lineStrong : rgba(pal.teal, 0.4);
      ctx.lineWidth = myelin === "none" ? 7 : 5;
      ctx.beginPath(); ctx.moveTo(nodes[0], y); ctx.lineTo(nodes[nodes.length - 1], y); ctx.stroke();
      ctx.restore();

      // أغلفة الميلين بين العقد
      for (let k = 0; k < NODES - 1; k++) {
        const xa = nodes[k], xb = nodes[k + 1];
        const l = Math.min(xa, xb), r = Math.max(xa, xb);
        if (myelin === "ok") {
          roundRect(ctx, l + 13, y - 17, r - l - 26, 34, 16);
          ctx.fillStyle = rgba(pal.teal, pal.light ? 0.15 : 0.2); ctx.fill();
          ctx.strokeStyle = rgba(pal.teal, 0.62); ctx.lineWidth = 1.7; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(l + 24, y - 8); ctx.lineTo(r - 24, y - 8);
          ctx.strokeStyle = rgba(pal.teal, 0.22); ctx.lineWidth = 2; ctx.stroke();
        } else if (myelin === "bad") {
          const w = r - l;
          // غلافان متآكلان مع فجوة في الوسط
          roundRect(ctx, l + 13, y - 16, w * 0.3, 32, 13);
          ctx.fillStyle = rgba(pal.rose, 0.09); ctx.fill();
          ctx.strokeStyle = rgba(pal.rose, 0.55); ctx.lineWidth = 1.6; ctx.setLineDash([7, 5]); ctx.stroke();
          roundRect(ctx, r - 13 - w * 0.3, y - 16, w * 0.3, 32, 13);
          ctx.fillStyle = rgba(pal.rose, 0.09); ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);
          const mx = (l + r) / 2;
          ctx.strokeStyle = pal.rose; ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.moveTo(mx - 6, y - 9); ctx.lineTo(mx + 6, y + 9); ctx.moveTo(mx + 6, y - 9); ctx.lineTo(mx - 6, y + 9); ctx.stroke();
        }
      }
      // عقد رانفييه
      for (let k = 0; k < NODES; k++) {
        const x = nodes[k];
        ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fillStyle = pal.gold; ctx.fill();
        ctx.strokeStyle = pal.panel; ctx.lineWidth = 1.5; ctx.stroke();
        if (myelin !== "none") {
          // قنوات أيونية على العقدة
          ctx.strokeStyle = rgba(pal.gold, 0.55); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x - 9, y - 15); ctx.lineTo(x + 9, y - 15); ctx.moveTo(x - 9, y + 15); ctx.lineTo(x + 9, y + 15); ctx.stroke();
        }
      }
      // سهم الاتجاه
      const ay = 40;
      ctx.save();
      ctx.strokeStyle = pal.faint; ctx.fillStyle = pal.faint; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(startX - dir * 24, ay); ctx.lineTo(endX + dir * 24, ay); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(endX + dir * 24, ay); ctx.lineTo(endX + dir * 24 - dir * 10, ay - 5); ctx.lineTo(endX + dir * 24 - dir * 10, ay + 5); ctx.closePath(); ctx.fill();
      ctx.direction = rtl ? "rtl" : "ltr";
      ctx.textAlign = rtl ? "right" : "left";
      ctx.font = font(600, 12.5); ctx.fillStyle = pal.muted;
      ctx.fillText(tr("اتجاه السيالة", "Sens du signal"), rtl ? 862 : 38, 26);
      ctx.restore();

      // نبضة كمون الفعل
      const apEvents = events.filter(e => e.type === "ap");
      if (apEvents.length) {
        for (const e of apEvents) {
          const dt = simT - e.t0;
          if (dt < -0.3 || dt > 11) continue;
          const q = clamp(dt / 8, 0, 1);
          const px = pulseX(q, nodes);
          const glow = ctx.createRadialGradient(px, y, 1, px, y, 26);
          glow.addColorStop(0, rgba("#ffffff", 0.95));
          glow.addColorStop(0.35, rgba(pal.rose, 0.85));
          glow.addColorStop(1, rgba(pal.rose, 0));
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, y, 26, 0, Math.PI * 2); ctx.fill();
          // أسهم الأيونات
          if (dt >= 0 && dt < 5.5) {
            ctx.save();
            ctx.font = font(700, 13);
            ctx.textAlign = "center";
            if (dt < 2.6) {
              const ix = px;
              ctx.strokeStyle = pal.rose; ctx.fillStyle = pal.rose; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(ix, y - 42); ctx.lineTo(ix, y - 24); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(ix, y - 22); ctx.lineTo(ix - 5, y - 31); ctx.lineTo(ix + 5, y - 31); ctx.closePath(); ctx.fill();
              ctx.fillText("Na⁺", ix, y - 49);
            } else {
              const ix = px;
              ctx.strokeStyle = pal.blue; ctx.fillStyle = pal.blue; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(ix, y + 24); ctx.lineTo(ix, y + 42); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(ix, y + 44); ctx.lineTo(ix - 5, y + 35); ctx.lineTo(ix + 5, y + 35); ctx.closePath(); ctx.fill();
              ctx.fillText("K⁺", ix, y + 60);
            }
            ctx.restore();
          }
        }
      } else if (events.some(e => e.type === "graded")) {
        // كمون متدرّج محلي عند بداية المحور
        const gx = startX + dir * 36;
        const gr = ctx.createRadialGradient(gx, y, 1, gx, y, 26);
        gr.addColorStop(0, rgba(pal.teal, 0.8)); gr.addColorStop(1, rgba(pal.teal, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(gx, y, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.muted; ctx.font = font(600, 12.5); ctx.textAlign = "center";
        ctx.fillText(tr("كمون متدرّج محلي", "Potentiel gradué local"), clamp(gx, 110, DW - 110), y + 62);
      }
    }

    function drawGraph(pal) {
      const GX = 82, GY = 228, GW = 778, GH = 176;
      const VTOP = 40, VBOT = -90;
      const vy = (v) => GY + ((VTOP - v) / (VTOP - VBOT)) * GH;
      const TMAX = 40;
      const vx = (t) => GX + (t / TMAX) * GW;

      roundRect(ctx, GX - 52, GY - 22, GW + 62, GH + 60, 14);
      ctx.fillStyle = rgba(pal.panel2, pal.light ? 0.55 : 0.6); ctx.fill();
      ctx.strokeStyle = pal.line; ctx.lineWidth = 1; ctx.stroke();

      // خطوط الشبكة
      ctx.save();
      ctx.lineWidth = 1;
      for (const v of [30, 0, -30, -55, -70, -90]) {
        const y = vy(v);
        ctx.strokeStyle = v === -55 ? rgba(pal.gold, 0.6) : pal.line;
        ctx.setLineDash(v === -55 ? [6, 5] : []);
        ctx.beginPath(); ctx.moveTo(GX, y); ctx.lineTo(GX + GW, y); ctx.stroke();
      }
      ctx.setLineDash([]);
      // محاور
      ctx.strokeStyle = pal.lineStrong; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(GX, GY); ctx.lineTo(GX, GY + GH); ctx.lineTo(GX + GW, GY + GH); ctx.stroke();
      // تسميات المحور العمودي
      ctx.fillStyle = pal.faint; ctx.font = font(500, 11); ctx.textAlign = "right"; ctx.textBaseline = "middle";
      for (const v of [30, 0, -30, -55, -70, -90]) {
        const lbl = (v > 0 ? "+" : "") + (v < 0 ? "−" : "") + Math.abs(v);
        ctx.fillText(iso(I.num(lbl)), GX - 8, vy(v));
      }
      // تسميات الزمن
      ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      for (const t of [0, 10, 20, 30, 40]) ctx.fillText(I.num(t), vx(t), GY + GH + 20);
      ctx.fillStyle = pal.muted; ctx.font = font(600, 12);
      ctx.fillText(T("apGraphTime"), GX + GW / 2, GY + GH + 36);
      // تسمية المحور العمودي أعلى اليسار
      ctx.textAlign = "left"; ctx.fillStyle = pal.muted;
      ctx.fillText(T("apGraphVolt"), GX - 44, GY - 8);
      // شروح المستويات
      ctx.font = font(600, 11.5); ctx.textAlign = "center";
      ctx.fillStyle = pal.gold2; ctx.fillText(T("apPeakLbl"), GX + 80, vy(30) - 7);
      ctx.fillStyle = pal.gold; ctx.fillText(T("apThreshLbl"), GX + 80, vy(-55) - 6);
      ctx.fillStyle = pal.muted; ctx.fillText(T("apRestLbl"), GX + 80, vy(-70) + 15);
      ctx.fillStyle = pal.blue; ctx.fillText(T("apHyperLbl"), GX + GW - 62, vy(-80) + 16);
      ctx.restore();

      // المنحنى
      ctx.save();
      ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.lineCap = "round";
      if (!events.length) {
        ctx.strokeStyle = pal.lineStrong; ctx.beginPath();
        ctx.moveTo(GX, vy(-70)); ctx.lineTo(GX + GW, vy(-70)); ctx.stroke();
      } else {
        const limit = Math.min(TMAX, simT);
        const STEPS = 240;
        let prev = null;
        for (let i = 0; i <= STEPS; i++) {
          const t = (i / STEPS) * TMAX;
          if (t > limit) break;
          const v = voltAt(t), x = vx(t), y = vy(v);
          if (prev) {
            ctx.strokeStyle = v > -55 ? pal.rose : v < -69.5 ? pal.blue : pal.teal;
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(x, y); ctx.stroke();
          }
          prev = { x, y, v };
        }
        if (prev && running) {
          ctx.beginPath(); ctx.arc(prev.x, prev.y, 5, 0, Math.PI * 2);
          ctx.fillStyle = pal.rose; ctx.fill();
          ctx.beginPath(); ctx.arc(prev.x, prev.y, 10, 0, Math.PI * 2);
          ctx.fillStyle = rgba(pal.rose, 0.22); ctx.fill();
        }
      }
      ctx.restore();
    }

    function render() {
      const pal = palette();
      ctx.clearRect(0, 0, DW, DH);
      const g = ctx.createRadialGradient(DW / 2, 120, 30, DW / 2, 140, 430);
      g.addColorStop(0, rgba(pal.rose, pal.light ? 0.06 : 0.08)); g.addColorStop(1, rgba(pal.rose, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, DW, DH);
      drawAxon(pal);
      drawGraph(pal);
    }

    els.myelinBtns.forEach(b => b.addEventListener("click", () => {
      myelin = b.getAttribute("data-ap-myelin"); updateControls(); clearAll();
    }));
    els.intensity.addEventListener("input", () => {
      intensity = Number(els.intensity.value) || 0;
      els.intOut.textContent = I.pct(intensity);
      clearAll();
    });
    els.repeat.addEventListener("click", () => { repeat = !repeat; updateControls(); clearAll(); });
    els.fire.addEventListener("click", fire);

    sizeCanvas(); updateControls(); updateReadout(); render();
    return {
      refresh() { sizeCanvas(); render(); },
      setActive(on) {
        active = !!on;
        if (!active) { if (raf) { cancelAnimationFrame(raf); raf = 0; } lastTs = 0; }
        else if (running && !raf) { lastTs = 0; raf = requestAnimationFrame(frame); }
      },
      destroy() { active = false; stopRaf(); }
    };
  }

  /* ==========================================================================
     3) المشبك والنواقل العصبية
     ========================================================================== */
  function synEngine(root) {
    const canvas = root.querySelector("#synCanvas");
    const ctx = canvas.getContext("2d");
    const el = (id) => root.querySelector("#" + id);
    const els = {
      types: el("synTypes"),
      reuptake: root.querySelector('[data-syn="reuptake"]'),
      receptor: root.querySelector('[data-syn="receptor"]'),
      toxin: root.querySelector('[data-syn="toxin"]'),
      fire: root.querySelector('[data-syn="fire"]'),
      band: el("synBand"), effect: el("synEffect"), level: el("synLevel"),
      status: el("synStatus"), note: el("synNote")
    };
    const FUSION = [250, 350, 450, 550, 650];
    const RESERVE = [[280, 82], [420, 68], [560, 78], [690, 96]];
    const RECEPTORS = [210, 290, 370, 450, 530, 610, 690];
    const TRANSPORTERS = [160, 740];
    const KIND_COLOR = { excit: "#f0c987", inhib: "#7fb3ff", mod: "#a99bff" };
    const PARTICLES = 10;
    let typeIdx = 0, reuptakeBlocked = false, receptorBlocked = false, toxin = false;
    let fired = false, p = 0, running = false, raf = 0, lastTs = 0, active = true, dpr = 1;
    const DUR = 2300;

    function sizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(DW * dpr); canvas.height = Math.round(DH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const cur = () => N.transmitters[typeIdx];
    function stopRaf() { if (raf) cancelAnimationFrame(raf); raf = 0; lastTs = 0; running = false; }
    function resetIdle() {
      stopRaf(); fired = false; p = 0;
      updateControls(); updateReadout(); render();
    }
    function updateControls() {
      const tx = cur();
      els.types.querySelectorAll(".seg-btn").forEach(b => {
        const on = b.getAttribute("data-syn-type") === tx.id;
        b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      const pairs = [[els.reuptake, reuptakeBlocked, "synReuptake"], [els.receptor, receptorBlocked, "synReceptorBlock"], [els.toxin, toxin, "synToxin"]];
      pairs.forEach(([b, on, key]) => {
        b.classList.toggle("active", !!on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.innerHTML = esc(T(key)) + ": <b>" + esc(on ? T("on") : T("off")) + "</b>";
      });
      els.note.textContent = I.lang === "fr" ? tx.noteFr : tx.noteAr;
    }
    function levelText() {
      if (!fired || toxin) return "—";
      if (reuptakeBlocked && p >= 0.5) return T("synAccum");
      if (receptorBlocked) return T("synHigh");
      if (p < 0.27) return T("synLow");
      if (p < 0.68) return T("synHigh");
      return T("synLow");
    }
    function effectText() {
      const tx = cur();
      if (!fired || p < 0.42 || toxin || receptorBlocked) return T("synNone");
      if (tx.kind === "excit") return T("synEPSP");
      if (tx.kind === "inhib") return T("synIPSP");
      return T("synMod");
    }
    function statusText() {
      if (!fired) return T("synIdle");
      if (toxin) return T("synStToxin");
      if (receptorBlocked) return T("synStBlocked");
      if (reuptakeBlocked && p >= 0.5) return T("synStReuptake");
      if (p < 0.2) return T("synStRelease");
      if (p < 0.5) return T("synStBind");
      if (p < 0.86) return T("synStEffect");
      return T("synStClear");
    }
    function updateReadout() {
      const tx = cur();
      if (!fired) { els.band.textContent = "—"; els.effect.textContent = "—"; els.level.textContent = "—"; }
      else {
        els.band.textContent = (I.lang === "fr" ? tx.fr : tx.ar) + " · " + (I.lang === "fr" ? tx.typeFr : tx.typeAr);
        els.effect.textContent = effectText();
        els.level.textContent = levelText();
      }
      els.status.textContent = statusText();
    }
    function fire() {
      stopRaf();
      fired = true; p = 0;
      if (reduceMotion()) { p = 1; firingDone(); return; }
      running = true; lastTs = 0;
      updateReadout(); render();
      raf = requestAnimationFrame(frame);
    }
    function firingDone() {
      running = false; fired = true; p = 1;
      updateReadout(); render();
    }
    function frame(ts) {
      raf = 0;
      if (!active || !running) { lastTs = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(64, ts - lastTs); lastTs = ts;
      p += dt / DUR;
      if (p >= 1) { p = 1; firingDone(); return; }
      updateReadout(); render();
      raf = requestAnimationFrame(frame);
    }

    // حالة جسيم ناقل رقم j عند التقدم p
    function particleState(j, now) {
      const src = FUSION[j % 5], tx = RECEPTORS[j % RECEPTORS.length];
      const start = 0.15 + (j % 5) * 0.014 + (j >= 5 ? 0.015 : 0);
      const travel = 0.2 + (j % 3) * 0.03;
      const arrive = start + travel;
      if (now < start) return null;
      if (receptorBlocked) {
        // يرتد عن المستقبل المحجوب ويبقى حرًّا في الشق
        if (now < arrive) {
          const k = smooth(start, arrive, now);
          return { x: lerp(src, tx, k), y: lerp(202, 286, k), bound: false, alpha: 1 };
        }
        const d = now - arrive;
        const drift = Math.min(1, d / 0.3);
        const hx = tx + Math.sin(j * 2.1) * (14 + d * 10);
        const hy = 270 + Math.cos(j * 1.7) * 10 - drift * 12;
        return { x: hx, y: hy, bound: false, alpha: 0.95 };
      }
      const unbind = 0.68 + (j % 5) * 0.016;
      if (now < arrive) {
        const k = smooth(start, arrive, now);
        const curve = Math.sin(k * Math.PI) * (j % 2 ? 9 : -9);
        return { x: lerp(src, tx, k) + curve, y: lerp(202, 288, k), bound: false, alpha: 1 };
      }
      if (now < unbind || reuptakeBlocked) {
        return { x: tx + Math.sin(j * 3.1) * 1.5, y: 291 + Math.cos(j * 1.9) * 1.2, bound: true, alpha: 1 };
      }
      // فك الارتباط والعودة إلى الناقل
      const exitEnd = 0.9 + (j % 5) * 0.012;
      const trx = TRANSPORTERS[j % 2];
      if (now < exitEnd) {
        const k = smooth(unbind, exitEnd, now);
        return { x: lerp(tx, trx, k), y: lerp(291, 200, k) - Math.sin(k * Math.PI) * 14, bound: false, alpha: 1 - k * 0.5 };
      }
      return null;
    }

    function drawVesicle(x, y, r, color, alpha, pal, scale) {
      ctx.save();
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      const rr = r * (scale || 1);
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2);
      ctx.fillStyle = rgba(color, 0.16); ctx.fill();
      ctx.strokeStyle = rgba(color, 0.85); ctx.lineWidth = 1.8; ctx.stroke();
      for (const [dx, dy] of [[-0.38, -0.15], [0.32, -0.3], [0.04, 0.36]]) {
        ctx.beginPath(); ctx.arc(x + dx * rr, y + dy * rr, Math.max(1.6, rr * 0.17), 0, Math.PI * 2);
        ctx.fillStyle = color; ctx.fill();
      }
      ctx.restore();
    }

    function render() {
      const pal = palette();
      const tx = cur();
      const color = tx.color;
      const kcol = KIND_COLOR[tx.kind] || color;
      const now = p;
      ctx.clearRect(0, 0, DW, DH);

      const bg = ctx.createRadialGradient(450, 130, 40, 450, 220, 500);
      bg.addColorStop(0, rgba(color, pal.light ? 0.08 : 0.1)); bg.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = bg; ctx.fillRect(0, 0, DW, DH);

      // ---------- النهاية قبل المشبكية ----------
      roundRect(ctx, 112, 16, 676, 184, 46);
      ctx.fillStyle = rgba(color, pal.light ? 0.08 : 0.11); ctx.fill();
      ctx.strokeStyle = rgba(color, 0.55); ctx.lineWidth = 2.2; ctx.stroke();
      // تدرّج داخلي
      const tg = ctx.createLinearGradient(0, 20, 0, 196);
      tg.addColorStop(0, rgba(color, 0.08)); tg.addColorStop(1, rgba(color, 0.02));
      roundRect(ctx, 118, 22, 664, 172, 42); ctx.fillStyle = tg; ctx.fill();

      ctx.fillStyle = pal.soft; ctx.font = font(700, 13.5);
      ctx.direction = isRtl() ? "rtl" : "ltr";
      ctx.textAlign = isRtl() ? "right" : "left";
      ctx.fillText(T("synPresyn"), isRtl() ? 770 : 132, 44);

      // حويصلات احتياطية
      RESERVE.forEach(([x, y], i) => {
        const jx = (toxin && fired && running) ? Math.sin(now * 46 + i) * 2 : 0;
        drawVesicle(x, y, 17, color, 0.95, pal, 1);
        if (jx) { /* اهتزاز خفيف عند الذيفان */ }
      });
      // حويصلات جاهزة للإطلاق
      for (let j = 0; j < FUSION.length; j++) {
        const fx = FUSION[j];
        const restY = 160;
        let x = fx, y = restY, alpha = 1, scale = 1;
        if (fired) {
          if (toxin) {
            x += Math.sin(now * 40 + j * 1.7) * 1.8;
            // علامة منع الاندماج
            ctx.strokeStyle = pal.rose; ctx.lineWidth = 2.2; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(fx - 5, 188); ctx.lineTo(fx + 5, 198); ctx.moveTo(fx + 5, 188); ctx.lineTo(fx - 5, 198); ctx.stroke();
          } else {
            const fuseStart = 0.02 + j * 0.016;
            const fuseAt = fuseStart + 0.09;
            const goneAt = fuseAt + 0.06;
            if (now < fuseStart) { y = restY; }
            else if (now < fuseAt) {
              const k = smooth(fuseStart, fuseAt, now);
              y = lerp(restY, 185, k); scale = 1 - 0.12 * k;
            } else if (now < goneAt) {
              const k = (now - fuseAt) / 0.06;
              y = 186; alpha = 1 - k; scale = 0.88 + 0.25 * k;
            } else if (now < 0.6) {
              alpha = 0;
            } else {
              const k = smooth(0.6, 0.78, now);
              alpha = k; y = lerp(178, restY, k);
            }
          }
        }
        if (alpha > 0.01) drawVesicle(x, y, 15, color, alpha, pal, scale);
      }

      // ---------- النواقل في الشق ----------
      // ناقلات إعادة القبض على غشاء النهاية قبل المشبكية
      TRANSPORTERS.forEach((txp, i) => {
        roundRect(ctx, txp - 15, 192, 30, 18, 7);
        ctx.fillStyle = rgba(pal.rose, reuptakeBlocked ? 0.1 : 0.22); ctx.fill();
        ctx.strokeStyle = reuptakeBlocked ? pal.faint : pal.rose; ctx.lineWidth = 1.8; ctx.stroke();
        if (reuptakeBlocked) {
          ctx.strokeStyle = pal.rose; ctx.lineWidth = 2.4; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(txp - 7, 194); ctx.lineTo(txp + 7, 208); ctx.moveTo(txp + 7, 194); ctx.lineTo(txp - 7, 208); ctx.stroke();
        } else if (fired && !toxin && !receptorBlocked && now > 0.7 && now < 0.95) {
          // وميض إعادة القبض
          ctx.beginPath(); ctx.arc(txp, 201, 16, 0, Math.PI * 2);
          ctx.fillStyle = rgba(pal.rose, 0.18 + 0.12 * Math.sin(now * 30 + i)); ctx.fill();
        }
      });

      // جسيمات الناقل
      if (fired && !toxin) {
        const boundRx = {};
        for (let j = 0; j < PARTICLES; j++) {
          const st = particleState(j, now);
          if (!st) continue;
          if (st.bound) { const rx = RECEPTORS[j % RECEPTORS.length]; boundRx[rx] = (boundRx[rx] || 0) + 1; }
          ctx.save(); ctx.globalAlpha = st.alpha;
          const pg = ctx.createRadialGradient(st.x, st.y, 0.5, st.x, st.y, 9);
          pg.addColorStop(0, rgba(color, 0.55)); pg.addColorStop(1, rgba(color, 0));
          ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(st.x, st.y, 9, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(st.x, st.y, 4.6, 0, Math.PI * 2);
          ctx.fillStyle = st.bound ? "#ffffff" : color; ctx.fill();
          ctx.strokeStyle = st.bound ? color : rgba("#ffffff", 0.65); ctx.lineWidth = 1.6; ctx.stroke();
          ctx.restore();
        }
        // تراكم إضافي عند حجب إعادة القبض
        if (reuptakeBlocked && now > 0.5) {
          const grow = smooth(0.5, 0.9, now);
          for (let k = 0; k < 14; k++) {
            const ax = 205 + ((k * 137) % 520);
            const ay = 230 + ((k * 53) % 46) + Math.sin(now * 16 + k) * 4;
            ctx.beginPath(); ctx.arc(ax, ay, 4.2 * (0.6 + 0.4 * grow), 0, Math.PI * 2);
            ctx.globalAlpha = 0.5 + 0.45 * grow;
            ctx.fillStyle = color; ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
        // تأثير على الغشاء بعد المشبكي
        const activeEffect = now >= 0.42 && !receptorBlocked;
        if (activeEffect) {
          for (let rx = 0; rx < RECEPTORS.length; rx++) {
            if (!boundRx[RECEPTORS[rx]] && !(reuptakeBlocked && now > 0.7)) continue;
            const x = RECEPTORS[rx];
            const eg = ctx.createRadialGradient(x, 314, 4, x, 314, 58);
            eg.addColorStop(0, rgba(kcol, 0.36)); eg.addColorStop(1, rgba(kcol, 0));
            ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(x, 314, 58, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // ---------- الغشاء بعد المشبكي ----------
      roundRect(ctx, 132, 300, 636, 26, 13);
      ctx.fillStyle = rgba(pal.teal, pal.light ? 0.14 : 0.16); ctx.fill();
      ctx.strokeStyle = rgba(pal.teal, 0.55); ctx.lineWidth = 2; ctx.stroke();

      // المستقبلات
      for (let r = 0; r < RECEPTORS.length; r++) {
        const x = RECEPTORS[r];
        const st = fired && !toxin ? particleState(r, now) : null;
        const bound = !receptorBlocked && st && st.bound;
        const rc = bound ? pal.gold2 : pal.teal;
        ctx.save();
        for (const s of [-1, 1]) {
          roundRect(ctx, x + s * 8 - 5, 282, 10, 62, 5);
          ctx.fillStyle = bound ? rgba(pal.gold, 0.35) : pal.panel3; ctx.fill();
          ctx.strokeStyle = rc; ctx.lineWidth = 1.7; ctx.stroke();
          // موقع الارتباط على السطح
          ctx.beginPath(); ctx.arc(x + s * 8, 284, 6, 0, Math.PI * 2);
          ctx.fillStyle = pal.panel2; ctx.fill(); ctx.strokeStyle = rc; ctx.lineWidth = 1.5; ctx.stroke();
        }
        if (bound) {
          // وميض الارتباط
          ctx.beginPath(); ctx.arc(x, 284, 14, 0, Math.PI * 2);
          ctx.fillStyle = rgba(pal.gold, 0.22 + 0.1 * Math.sin(now * 30 + r)); ctx.fill();
          // فتحة القناة
          ctx.beginPath(); ctx.moveTo(x, 286); ctx.lineTo(x, 340);
          ctx.strokeStyle = rgba(rc, 0.8); ctx.lineWidth = 2; ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]);
        }
        if (receptorBlocked) {
          // حاصر المستقبلات
          ctx.beginPath(); ctx.arc(x, 280, 8, 0, Math.PI * 2);
          ctx.fillStyle = pal.rose; ctx.fill();
          ctx.strokeStyle = pal.panel; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = pal.panel; ctx.font = font(700, 10); ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText("✕", x, 280.5); ctx.textBaseline = "alphabetic";
        }
        ctx.restore();
      }

      // تسميات
      ctx.save();
      ctx.font = font(600, 12.5); ctx.fillStyle = pal.muted;
      ctx.textAlign = "left"; ctx.direction = "ltr";
      ctx.fillText(T("synCleft"), 16, 262);
      ctx.fillText(T("synPostsyn"), 16, 350);
      ctx.fillStyle = pal.teal;
      ctx.fillText(T("synReceptorLbl"), 786, 314);
      ctx.fillStyle = pal.rose;
      ctx.fillText(T("synReuptakeLbl"), 16, 188);
      // سهم توضيحي إلى المستقبل
      ctx.strokeStyle = rgba(pal.teal, 0.45); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(782, 310); ctx.lineTo(756, 310); ctx.stroke();
      ctx.restore();

      // شارة التأثير أسفل القسم بعد المشبكي
      if (fired && now >= 0.4) {
        let label, col;
        if (toxin || receptorBlocked) { label = T("synNone"); col = pal.muted; }
        else if (tx.kind === "excit") { label = T("synEPSP"); col = pal.gold2; }
        else if (tx.kind === "inhib") { label = T("synIPSP"); col = pal.blue; }
        else { label = T("synMod"); col = pal.violet; }
        ctx.save();
        ctx.font = font(700, 14);
        const w = Math.min(830, ctx.measureText(label).width + 44);
        const bx = (DW - w) / 2;
        roundRect(ctx, bx, 398, w, 34, 17);
        ctx.fillStyle = rgba(col, pal.light ? 0.12 : 0.16); ctx.fill();
        ctx.strokeStyle = rgba(col, 0.6); ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = col; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(label, DW / 2, 415.5);
        ctx.textBaseline = "alphabetic";
        ctx.restore();
      } else if (!fired) {
        ctx.save();
        ctx.font = font(500, 13); ctx.fillStyle = pal.faint; ctx.textAlign = "center";
        ctx.fillText(T("synWait"), DW / 2, 416);
        ctx.restore();
      }
    }

    els.types.addEventListener("click", (e) => {
      const b = e.target.closest("[data-syn-type]");
      if (!b) return;
      const i = N.transmitters.findIndex(t => t.id === b.getAttribute("data-syn-type"));
      if (i < 0) return;
      typeIdx = i; resetIdle();
    });
    const bindToggle = (btn, get, set) => btn.addEventListener("click", () => { set(!get()); resetIdle(); });
    bindToggle(els.reuptake, () => reuptakeBlocked, v => { reuptakeBlocked = v; });
    bindToggle(els.receptor, () => receptorBlocked, v => { receptorBlocked = v; });
    bindToggle(els.toxin, () => toxin, v => { toxin = v; });
    els.fire.addEventListener("click", fire);

    sizeCanvas(); updateControls(); updateReadout(); render();
    return {
      refresh() { sizeCanvas(); render(); },
      setActive(on) {
        active = !!on;
        if (!active) { if (raf) { cancelAnimationFrame(raf); raf = 0; } lastTs = 0; }
        else if (running && !raf) { lastTs = 0; raf = requestAnimationFrame(frame); }
      },
      destroy() { active = false; stopRaf(); }
    };
  }

  /* ==========================================================================
     4) خريطة التشريح التفاعلية
     ========================================================================== */
  function mapEngine(root) {
    const info = root.querySelector("#mapInfo");
    const partEls = Array.from(root.querySelectorAll(".map-part"));
    const chips = Array.from(root.querySelectorAll("[data-part-chip]"));
    let selected = null;

    function select(id) {
      const part = N.parts.find(x => x.id === id);
      if (!part) return;
      selected = id;
      partEls.forEach(el => {
        const on = el.getAttribute("data-part") === id;
        el.classList.toggle("active", on);
        el.setAttribute("aria-pressed", on ? "true" : "false");
      });
      chips.forEach(c => {
        const on = c.getAttribute("data-part-chip") === id;
        c.classList.toggle("active", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      info.innerHTML = mapInfoHtml(part);
    }

    partEls.forEach(el => {
      el.addEventListener("click", () => select(el.getAttribute("data-part")));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(el.getAttribute("data-part")); }
      });
    });
    chips.forEach(c => c.addEventListener("click", () => select(c.getAttribute("data-part-chip"))));

    return {
      refresh() {
        partEls.forEach(el => el.classList.toggle("active", el.getAttribute("data-part") === selected));
        chips.forEach(c => c.classList.toggle("active", c.getAttribute("data-part-chip") === selected));
        info.innerHTML = mapInfoHtml(selected ? N.parts.find(x => x.id === selected) : null);
      },
      setActive() {},
      destroy() {}
    };
  }

  /* ==========================================================================
     إنشاء القسم وربط التبويبات
     ========================================================================== */
  function create(root) {
    const engines = {
      sense: senseEngine(root), ap: apEngine(root),
      syn: synEngine(root), map: mapEngine(root)
    };
    const tabs = Array.from(root.querySelectorAll("[data-anat-tab]"));
    const panels = Array.from(root.querySelectorAll("[data-anat-panel]"));
    let current = "sense";

    function setActive(tab) {
      if (!engines[tab]) tab = "sense";
      current = tab;
      tabs.forEach(t => {
        const on = t.getAttribute("data-anat-tab") === tab;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(p => { p.hidden = p.getAttribute("data-anat-panel") !== tab; });
      Object.keys(engines).forEach(k => engines[k].setActive(k === tab));
      try { engines[tab].refresh(); } catch (_) {}
    }

    tabs.forEach(t => {
      t.addEventListener("click", () => setActive(t.getAttribute("data-anat-tab")));
      t.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const i = tabs.indexOf(t);
        const step = e.key === "ArrowRight" ? 1 : -1;
        const next = tabs[(i + step + tabs.length) % tabs.length];
        next.focus(); setActive(next.getAttribute("data-anat-tab"));
      });
    });
    setActive("sense");

    return {
      get activeTab() { return current; },
      setActive,
      refresh() { Object.keys(engines).forEach(k => engines[k].refresh()); },
      destroy() { Object.keys(engines).forEach(k => engines[k].destroy()); }
    };
  }

  ZN.neuroSim = { markup: markup, create: create };
})();
