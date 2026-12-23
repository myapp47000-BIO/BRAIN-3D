/* ==========================================================================
   ذاكرة ونسيان — منطق التطبيق: التوجيه، الواجهات، التفاعل، التخزين المحلي
   ========================================================================== */
(function () {
  "use strict";

  const D = ZN.data;
  const I = ZN.i18n;
  const T = (arText, frText) => I.t(arText, frText);
  const ar = (n) => I.num(n);

  const SECTIONS = [
    { id: "home", name: "البداية" },
    { id: "concepts", name: "المفاهيم" },
    { id: "theories", name: "النظريات" },
    { id: "brain", name: "المخ ثلاثي الأبعاد" },
    { id: "anatomy", name: "تشريح الدماغ والأعصاب" },
    { id: "diseases", name: "أمراض الذاكرة" },
    { id: "forgetting", name: "النسيان والأعراض" },
    { id: "clinic", name: "التشخيص والعلاج" },
    { id: "kids", name: "ذاكرة الصغار" },
    { id: "boost", name: "تحفيز الذاكرة" },
    { id: "tests", name: "اختبارات الذاكرة" },
    { id: "method", name: "المنهج والمصادر" }
  ];
  const TRACKED = SECTIONS.filter(s => s.id !== "home").map(s => s.id);
  const SECTION_NAME = {};
  SECTIONS.forEach(s => { SECTION_NAME[s.id] = s.name; });
  // الأقسام التراثية التي لم تُترجم بعد: تُعرض بالعربية داخل حاوية RTL في الوضع الفرنسي
  const LEGACY_ROUTES = ["concepts", "theories", "diseases", "forgetting", "clinic", "kids", "boost", "tests", "method"];
  function sectionName(id) {
    if (id === "home" && I.isFr) return I.fr.sections.home;
    return I.isFr ? (I.fr.sections[id] || id) : (SECTION_NAME[id] || "");
  }

  /* ---------- عناصر الصفحة ---------- */
  const viewRoot = document.getElementById("viewRoot");
  const crumbText = document.getElementById("crumbText");
  const sidebar = document.getElementById("sidebar");
  const scrim = document.getElementById("scrim");
  const menuBtn = document.getElementById("menuBtn");
  const nav = document.getElementById("nav");
  const themeBtn = document.getElementById("themeBtn");
  const installBtn = document.getElementById("installBtn");
  const toastEl = document.getElementById("toast");
  const ringFg = document.getElementById("ringFg");
  const progressPct = document.getElementById("progressPct");
  const progressLabel = document.getElementById("progressLabel");
  const searchOverlay = document.getElementById("searchOverlay");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  const searchClose = document.getElementById("searchClose");
  const langBtn = document.getElementById("langBtn");
  const langBtnLabel = document.getElementById("langBtnLabel");
  const shareBtn = document.getElementById("shareBtn");
  const shareOverlay = document.getElementById("shareOverlay");
  const shareClose = document.getElementById("shareClose");
  const shareUrl = document.getElementById("shareUrl");
  const shareCopy = document.getElementById("shareCopy");
  const shareSystem = document.getElementById("shareSystem");
  const shareWhatsapp = document.getElementById("shareWhatsapp");
  const shareTelegram = document.getElementById("shareTelegram");
  const shareEmail = document.getElementById("shareEmail");
  const shareX = document.getElementById("shareX");

  let currentRoute = "";
  let incomingFocus = null;
  let currentHeroBrain = null;
  let currentBrain = null;
  let currentAnatomy = null;
  let activeTest = null;
  let toastTimer = 0;

  /* ---------- التخزين ---------- */
  const K_STATE = "zn.state.v1";
  const K_THEME = "zn.theme";
  const K_FLASH = "zn.flash.v1";

  function readJSON(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (_) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }
  const state = Object.assign({ visited: [] }, readJSON(K_STATE, {}));
  if (!Array.isArray(state.visited)) state.visited = [];
  state.visited = state.visited.filter(v => TRACKED.includes(v));

  function markVisited(route) {
    if (route !== "home" && TRACKED.includes(route) && !state.visited.includes(route)) {
      state.visited.push(route);
      writeJSON(K_STATE, state);
    }
    updateProgress();
  }
  function updateProgress() {
    const total = TRACKED.length;
    const done = state.visited.length;
    const pct = Math.round(done / total * 100);
    const c = 2 * Math.PI * 18;
    ringFg.style.strokeDashoffset = String(c * (1 - pct / 100));
    progressPct.textContent = I.pct(pct);
    progressLabel.textContent = I.isFr
      ? (done === 0 ? I.fr.progress.start : done >= total ? I.fr.progress.allDone : I.fr.progress.done(done, total))
      : (done === 0 ? "ابدأ من المفاهيم"
        : done >= total ? "أكملت الرحلة كاملة — أعد الاختبارات لتثبيت ما تعلمته"
        : "أنجزت " + ar(done) + " من " + ar(total) + " أقسام");
  }

  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms || 2600);
  }

  /* ---------- السمة ---------- */
  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f4efe4" : "#070d18");
    if (persist !== false) { try { localStorage.setItem(K_THEME, theme); } catch (_) {} }
    if (currentBrain) currentBrain.refresh();
    if (currentHeroBrain) currentHeroBrain.refresh();
    if (currentAnatomy) currentAnatomy.refresh();
  }
  let savedTheme = null;
  try { savedTheme = localStorage.getItem(K_THEME); } catch (_) {}
  applyTheme(savedTheme === "light" ? "light" : "dark", false);

  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(next);
  });

  /* ---------- اللغة والاتجاه ---------- */
  function syncLangUI() {
    if (I.isFr) {
      langBtnLabel.textContent = "ع";
      langBtn.setAttribute("aria-label", "Passer à l'arabe");
      langBtn.setAttribute("title", "Langue : français");
    } else {
      langBtnLabel.textContent = "FR";
      langBtn.setAttribute("aria-label", "التبديل إلى الفرنسية");
      langBtn.setAttribute("title", "اللغة: العربية");
    }
  }
  syncLangUI();
  langBtn.addEventListener("click", () => { I.setLang(I.isFr ? "ar" : "fr"); });
  I.onChange(() => {
    syncLangUI();
    searchIndex = null;
    updateProgress();
    render();
    if (!shareOverlay.hidden) updateShareLinks();
    toast(T("لغة الواجهة: العربية.", I.fr.lang.switchedFr));
  });

  /* ---------- مشاركة التطبيق ---------- */
  function appShareUrl() {
    if (location.origin && location.origin !== "null") return location.origin + location.pathname;
    return location.href.split("#")[0].split("?")[0];
  }
  function shareCard() {
    return {
      title: T("ذاكرة ونسيان — بين الطب والفلسفة", I.fr.share.cardTitle),
      text: T("تعرّف على «ذاكرة ونسيان»: تطبيق تفاعلي عن الذاكرة والدماغ والأعصاب.", I.fr.share.cardText)
    };
  }
  function updateShareLinks() {
    const url = appShareUrl();
    const c = shareCard();
    shareUrl.value = url;
    shareWhatsapp.href = "https://wa.me/?text=" + encodeURIComponent(c.text + " " + url);
    shareTelegram.href = "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(c.text);
    shareEmail.href = "mailto:?subject=" + encodeURIComponent(c.title) + "&body=" + encodeURIComponent(c.text + "\n" + url);
    shareX.href = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(c.text) + "&url=" + encodeURIComponent(url);
    shareSystem.hidden = !(navigator.share && typeof navigator.share === "function");
    shareCopy.textContent = T("نسخ الرابط", I.fr.share.copy);
  }
  function openShare() {
    updateShareLinks();
    shareOverlay.hidden = false;
    setSidebar(false);
    setTimeout(() => { try { shareUrl.focus(); shareUrl.select(); } catch (_) {} }, 40);
  }
  function closeShare() { shareOverlay.hidden = true; }
  async function copyShareLink() {
    const url = shareUrl.value;
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(url); ok = true; }
    } catch (_) {}
    if (!ok) {
      try { shareUrl.focus(); shareUrl.select(); shareUrl.setSelectionRange(0, url.length); ok = document.execCommand("copy"); } catch (_) {}
    }
    if (ok) {
      toast(T("تم نسخ رابط التطبيق.", I.fr.share.copied));
      shareCopy.textContent = T("تم النسخ ✓", "Copié ✓");
      setTimeout(() => { shareCopy.textContent = T("نسخ الرابط", I.fr.share.copy); }, 1800);
    } else {
      try { shareUrl.focus(); shareUrl.select(); } catch (_) {}
      toast(T("انسخ الرابط يدويًا من الحقل أعلاه.", I.fr.share.copyFail));
    }
  }
  shareBtn.addEventListener("click", openShare);
  shareClose.addEventListener("click", closeShare);
  shareOverlay.addEventListener("click", (e) => { if (e.target === shareOverlay) closeShare(); });
  shareCopy.addEventListener("click", copyShareLink);
  shareSystem.addEventListener("click", async () => {
    const c = shareCard();
    try { await navigator.share({ title: c.title, text: c.text, url: appShareUrl() }); } catch (_) {}
  });

  /* ---------- القائمة الجانبية (الجوال) ---------- */
  function setSidebar(open) {
    sidebar.classList.toggle("open", open);
    scrim.hidden = !open;
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  menuBtn.addEventListener("click", () => setSidebar(!sidebar.classList.contains("open")));
  scrim.addEventListener("click", () => setSidebar(false));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setSidebar(false); });

  /* ==========================================================================
     أدوات عرض مشتركة
     ========================================================================== */
  function sectionHead(kicker, title, lead) {
    return `<header class="section-head">
      <div class="kicker">${kicker}</div>
      <h1>${title}</h1>
      ${lead ? `<p class="lead">${lead}</p>` : ""}
    </header>`;
  }

  function evBadge(ev) {
    const map = {
      strong: ["دليل قوي", "strong"],
      mid: ["دليل متوسط", "mid"],
      low: ["دليل محدود", "low"]
    };
    const m = map[ev] || map.low;
    return `<span class="evidence ${m[1]}">● ${m[0]}</span>`;
  }

  function diseaseBadge(badge) {
    return `<span class="badge gold">${badge}</span>`;
  }

  /* ==========================================================================
     الصفحة الرئيسية
     ========================================================================== */
  function homeView() {
    const statsData = I.isFr ? I.fr.stats : D.stats;
    const stats = statsData.map(s => `<div class="stat"><b>${s.value}</b><span>${s.label}</span></div>`).join("");
    const mapCards = [
      { icon: "◈", title: T("المفاهيم", "Concepts"), desc: T("تعريفات دقيقة للذاكرة والترميز والتوطيد والاسترجاع والنسيان… مع الأثر الفلسفي والتراثي لكل مفهوم.", "Définitions précises de la mémoire, de l'encodage, de la consolidation, du rappel et de l'oubli… avec l'apport philosophique et patrimonial de chaque notion."), href: "#/concepts" },
      { icon: "⟡", title: T("النظريات", "Théories"), desc: T("خط زمني من أفلاطون وابن سينا إلى خلايا الأثر وإعادة التوطيد والنماذج التنبؤية.", "Chronologie de Platon et Avicenne aux cellules de l'engramme, à la reconsolidation et aux modèles prédictifs."), href: "#/theories" },
      { icon: "◉", title: T("المخ ثلاثي الأبعاد", "Cerveau 3D"), desc: T("نموذج تشريحي ثلاثي الأبعاد للمخ تدوّره بنفسك: ١١ منطقة، البنى العميقة، ومحاكاة إصابات الذاكرة وأعراضها.", "Un modèle anatomique 3D du cerveau à faire tourner : 11 régions, structures profondes et simulation des lésions de la mémoire."), href: "#/brain" },
      { icon: "⌘", title: T("تشريح الدماغ والأعصاب", "Anatomie du cerveau et des nerfs"), desc: T("أربع نوافذ تفاعلية: محاكاة الإحساس، السيالة العصبية، المشبك والنواقل، وخريطة تشريحية للأعصاب.", "Quatre fenêtres interactives : simulation des sens, influx nerveux, synapse et neurotransmetteurs, carte anatomique des nerfs."), href: "#/anatomy" },
      { icon: "✚", title: T("أمراض الذاكرة", "Maladies de la mémoire"), desc: T("ألزهايمر، الخرف الوعائي، أجسام ليوي، كورساكوف، الصدمة، الصرع… بأعراضها وآلياتها.", "Alzheimer, démence vasculaire, corps de Lewy, Korsakoff, stress post-traumatique, épilepsie… symptômes et mécanismes."), href: "#/diseases" },
      { icon: "✦", title: T("ذاكرة الصغار", "Mémoire de l'enfant"), desc: I.isFr ? `${D.kids.length} techniques classiques et modernes, avec un générateur de programme hebdomadaire selon l'âge et l'objectif.` : `${ar(D.kids.length)} تقنية كلاسيكية وحديثة، مع مولّد خطة أسبوعية بحسب العمر والهدف.`, href: "#/kids" },
      { icon: "◎", title: T("اختبارات الذاكرة حسب العمر", "Tests de mémoire selon l'âge"), desc: T("١٤ اختبارًا تفاعليًا مستوحى من مهام معيارية عالميًا (مدى الأرقام، كورسي، ستروب، تتبّع المسار، N-Back، الطلاقة اللفظية…) مع نصائح لكل فئة عمرية.", "14 tests interactifs inspirés de tâches standardisées mondiales (empan de chiffres, Corsi, Stroop, Trail Making, N-Back, fluence verbale…) avec des conseils par âge."), href: "#/tests" }
    ].map(c => `<a class="card card-clickable" href="${c.href}">
        <div class="card-top"><div class="card-ico">${c.icon}</div></div>
        <h3>${c.title}</h3>
        <p class="small muted">${c.desc}</p>
      </a>`).join("");

    return `
      <div class="hero">
        <div class="hero-grid">
          <div class="hero-copy">
            <div class="hero-eyebrow"><b>${T("منهجي · تفاعلي · ثلاثي الأبعاد", "Méthodique · interactif · 3D")}</b><span>•</span><span>${T("يعمل دون اتصال", "Fonctionne hors ligne")}</span></div>
            <h1>${T('الذاكرةُ والنسيانُ<span class="line-2">بين الطب والفلسفة</span>', 'La mémoire et l\'oubli<span class="line-2">entre médecine et philosophie</span>')}</h1>
            <p class="lead">${T("من «اللوح الشمعي» عند أفلاطون إلى «خلايا الأثر» في علم الأعصاب، ومن «الحافظة» عند ابن سينا إلى خرائط الحُصين: رحلةٌ منظّمة في سؤالٍ واحد — <strong>كيف نتذكّر، وكيف ننسى، وماذا نفعل حين يختلّ التذكّر؟</strong>", "De la « tablette de cire » de Platon aux « cellules de l'engramme » des neurosciences, et de la « faculté de conservation » d'Avicenne aux cartes de l'hippocampe : un parcours ordonné autour d'une seule question — <strong>comment nous souvenons-nous, comment oublions-nous, et que faire lorsque le rappel se dérègle ?</strong>")}</p>
            <div class="hero-actions">
              <a class="btn btn-primary" href="#/concepts">${T("ابدأ الرحلة", "Commencer le parcours")}</a>
              <a class="btn" href="#/brain">${T("استكشف المخ ثلاثي الأبعاد", "Explorer le cerveau 3D")}</a>
              <a class="btn btn-ghost" href="#/tests">${T("جرّب اختبارًا", "Essayer un test")}</a>
            </div>
            <div class="hero-stats">
              <div><strong>${ar(D.concepts.length)}</strong><span>${T("مفهومًا أساسيًا", "concepts clés")}</span></div>
              <div><strong>${ar(D.theories.length)}</strong><span>${T("نظرية ومحطة", "théories et étapes")}</span></div>
              <div><strong>${ar(D.regions.length)}</strong><span>${T("منطقة دماغية", "régions cérébrales")}</span></div>
              <div><strong>${ar(ZN.tests.list.length)}</strong><span>${T("اختبارًا تفاعليًا", "tests interactifs")}</span></div>
            </div>
          </div>
          <div class="hero-visual">
            <div class="brain-stage hero-stage">
              <canvas id="heroBrain" aria-label="${T("نموذج تشريحي ثلاثي الأبعاد للمخ البشري", "Modèle anatomique tridimensionnel du cerveau humain")}"></canvas>
              <span class="stage-corner tl">${T("3D · تشريحي", "3D · anatomique")}</span>
              <span class="stage-tag"><i></i> ${T("نموذج حي", "Modèle vivant")}</span>
              <div class="hero-float"><b>${T("اسحب لتدوير النموذج", "Glissez pour faire tourner le modèle")}</b><span>${T("نموذج تشريحي تقريبي للعرض التعليمي، لا لقياس التشريح.", "Modèle anatomique approximatif à but pédagogique, non destiné à la mesure anatomique.")}</span></div>
            </div>
          </div>
        </div>
        <div class="stat-strip">${stats}</div>
      </div>

      <section class="mt3">
        <header class="section-head">
          <div class="kicker">${T("خريطة الرحلة", "Carte du parcours")}</div>
          <h2>${T("أحد عشر قسمًا تنتقل بك من المفهوم إلى العيادة إلى التدريب", "Onze sections, du concept à la clinique en passant par l'entraînement")}</h2>
          <p class="lead">${T("يمكنك اتباع الترتيب أو القفز مباشرة إلى ما يهمّك. يُسجَّل تقدّمك محليًا على جهازك.", "Suivez l'ordre ou allez directement à ce qui vous intéresse. Votre progression est enregistrée localement sur votre appareil.")}</p>
        </header>
        <div class="grid g3">${mapCards}</div>
      </section>

      <div class="big-quote">${T('«الذاكرةُ ليست خزانةً للماضي، بل <span>ورشةٌ</span> يعيد فيها الدماغُ بناءَ ما نحتاجه منه في كلّ مرة.»', '« La mémoire n\'est pas un coffre du passé, mais un <span>atelier</span> où le cerveau reconstruit à chaque fois ce dont il a besoin. »')}</div>

      <div class="grid g2 mt2">
        <div class="card">
          <div class="card-top"><div class="card-ico">§</div></div>
          <h3>${T("لماذا فلسفة وطب معًا؟", "Pourquoi philosophie et médecine ?")}</h3>
          <p class="small muted">${T("الطب يجيب عن «كيف»: أي شبكة تُرمّز، وأي دواء يبطئ التدهور. والفلسفة تسأل عن «ماذا يعني»: هل النسيان فقدان أم تحرّر؟ وهل الذكرى شهادة أم إعادة تأليف؟ كلاهما يضيء الآخر.", "La médecine répond au « comment » : quel réseau encode, quel médicament ralentit le déclin. La philosophie demande « ce que cela signifie » : l'oubli est-il perte ou libération ? Le souvenir est-il témoignage ou réécriture ? Chacune éclaire l'autre.")}</p>
        </div>
        <div class="card">
          <div class="card-top"><div class="card-ico">◷</div></div>
          <h3>${T("كيف تستعمل التطبيق؟", "Comment utiliser l'application ?")}</h3>
          <p class="small muted">${T("ابدأ بالمفاهيم والنظريات لبناء اللغة، ثم قلّب المخ ثلاثي الأبعاد واستكشف الأمراض، ثم تدرّب عبر الاختبارات وخطة الصغار. فعّل «تثبيت التطبيق» ليعمل دون اتصال.", "Commencez par les concepts et les théories pour bâtir le vocabulaire, explorez le cerveau 3D et l'anatomie, puis les maladies, avant de vous entraîner avec les tests et la mémoire de l'enfant. Activez « Installer l'application » pour l'utiliser hors ligne.")}</p>
        </div>
      </div>

      <div class="callout rose mt3"><strong>${T("تنبيه:", "Remarque :")}</strong> ${T(D.disclaimer, I.fr.disclaimer)}</div>
    `;
  }

  function initHome() {
    const canvas = document.getElementById("heroBrain");
    if (canvas && ZN.brain3d) {
      currentHeroBrain = ZN.brain3d.create(canvas, {
        hero: true, detail: 0.62, autoRotate: true
      });
    }
  }

  /* ==========================================================================
     المفاهيم + بطاقات المراجعة
     ========================================================================== */
  function conceptCard(c) {
    return `<article class="concept" data-focus-id="${c.id}">
      <div class="card-top" style="margin-bottom:0">
        <span class="card-ico" style="width:34px;height:34px;flex:0 0 34px;font-size:.9rem">${c.icon || "◈"}</span>
        <span class="tiny muted">${c.tags ? c.tags[0] : ""}</span>
      </div>
      <h3>${c.term}</h3>
      <div class="en">${c.en}</div>
      <p class="def">${c.short}</p>
      <div class="ancient"><b>من التراث:</b> ${c.ancient}</div>
      <details class="more-details">
        <summary>تفصيل ومثال</summary>
        <p>${c.detail}</p>
        <p><b>مثال:</b> ${c.example}</p>
        <div class="tag-row">${(c.tags || []).map(t => `<span class="tag">${t}</span>`).join("")}</div>
      </details>
    </article>`;
  }

  function conceptsView() {
    const cards = D.concepts.map(conceptCard).join("");
    return `
      ${sectionHead("المعرفة · المفاهيم",
        "المفاهيم: <em>مفاتيح</em> اللغة العلمية والفلسفية",
        "قبل أن نسأل «كيف ننسى؟» يجب أن نتفق على معنى الكلمات. لكل مفهوم هنا تعريف معاصر، وأثرٌ من التراث الفلسفي والطبي، وتفصيل ومثال.")}
      <div class="callout teal">
        <strong>ملاحظة منهجية:</strong> التعريفات العلمية هنا وصفية قابلة للتعديل مع تقدّم البحث، أما التعريفات التراثية فهي سياقية-تاريخية؛ نجمعها للفهم لا للمطابقة الحرفية بين عصرين.
      </div>
      <div class="concept-grid">${cards}</div>

      <section class="mt3" id="flashcards">
        <header class="section-head">
          <div class="kicker">تدريب</div>
          <h2>بطاقات المراجعة</h2>
          <p class="lead">استرجع التعريف قبل قلب البطاقة — هذه هي «ممارسة الاسترجاع» نفسها التي يوصي بها القسم.</p>
        </header>
        <div class="card">
          <div class="flash-wrap">
            <div class="tiny muted" id="flashCounter">—</div>
            <div class="flashcard" id="flashcard" role="button" tabindex="0" aria-label="اقلب البطاقة">
              <div class="flash-inner">
                <div class="flash-face front">
                  <div class="lbl">المفهوم</div>
                  <h3 id="flashFront">…</h3>
                  <span class="hint">انقر أو اضغط Enter لقلب البطاقة</span>
                </div>
                <div class="flash-face back">
                  <div class="lbl">التعريف</div>
                  <p id="flashBack" style="font-size:.9rem"></p>
                  <span class="hint">انقر للعودة</span>
                </div>
              </div>
            </div>
            <div class="test-actions">
              <button class="btn btn-sm" id="flashPrev">السابق</button>
              <button class="btn btn-sm" id="flashFlip">اقلب البطاقة</button>
              <button class="btn btn-sm btn-primary" id="flashKnown">أتقنتها ✓</button>
              <button class="btn btn-sm" id="flashNext">التالي</button>
              <button class="btn btn-sm btn-ghost" id="flashReset" title="إعادة ضبط البطاقات">↺</button>
            </div>
          </div>
        </div>
      </section>

      <div class="callout mt3"><strong>من النص إلى الاختبار:</strong> جرّب «اختبار المفاهيم» في قسم الاختبارات لترى الفرق بين إعادة القراءة والاسترجاع الفعّال.</div>
    `;
  }

  function initConcepts(root) {
    const card = root.querySelector("#flashcard");
    if (!card) return;
    let deck = [];
    let idx = 0;
    let known = readJSON(K_FLASH, []);
    if (!Array.isArray(known)) known = [];

    function shuffleDeck() {
      deck = D.concepts.slice();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
    }
    function render() {
      const c = deck[idx];
      if (!c) return;
      root.querySelector("#flashFront").textContent = c.term;
      root.querySelector("#flashBack").textContent = c.short + " — ومن التراث: " + c.ancient;
      root.querySelector("#flashCounter").textContent = "البطاقة " + ar(idx + 1) + " من " + ar(deck.length) + " · أتقنت " + ar(known.length);
      card.classList.remove("flipped");
    }
    function flip() { card.classList.toggle("flipped"); }
    function go(delta) {
      idx = (idx + delta + deck.length) % deck.length;
      render();
    }
    function markKnown() {
      const c = deck[idx];
      if (c && !known.includes(c.id)) known.push(c.id);
      writeJSON(K_FLASH, known);
      if (known.length === deck.length) { toast("أتقنت جميع البطاقات — أعد الضبط لمراجعة جديدة."); }
      go(1);
    }

    shuffleDeck();
    // ابدأ بأول بطاقة غير متقنة إن وُجدت
    const firstUnknown = deck.findIndex(c => !known.includes(c.id));
    idx = firstUnknown >= 0 ? firstUnknown : 0;
    render();

    card.addEventListener("click", flip);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
    root.querySelector("#flashFlip").addEventListener("click", flip);
    root.querySelector("#flashPrev").addEventListener("click", () => go(-1));
    root.querySelector("#flashNext").addEventListener("click", () => go(1));
    root.querySelector("#flashKnown").addEventListener("click", markKnown);
    root.querySelector("#flashReset").addEventListener("click", () => {
      known = []; writeJSON(K_FLASH, known); shuffleDeck(); idx = 0; render();
      toast("أُعيد ضبط البطاقات.");
    });
  }

  /* ==========================================================================
     النظريات
     ========================================================================== */
  function theoryHtml(t) {
    return `<div class="tl-item ${t.era === "modern" ? "modern" : "ancient"}" data-focus-id="${t.id}">
      <div class="tl-year">${t.year} · ${t.type}</div>
      <h3>${t.title}</h3>
      <div class="who">${t.who}</div>
      <p>${t.summary}</p>
      <p><strong>الفكرة المركزية:</strong> ${t.idea}</p>
      <p class="muted"><strong>نقد وتقييم:</strong> ${t.critique}</p>
      <div class="tag-row">${t.tags.map(g => `<span class="tag">${g}</span>`).join("")} <span class="tag ${t.era === "modern" ? "teal" : "gold"}">${t.era === "modern" ? "حديث" : "قديم/تراثي"}</span></div>
    </div>`;
  }

  function theoriesView() {
    const filters = [
      ["all", "الكل"], ["ancient", "قديم وتراثي"], ["modern", "حديث وعلمي"],
      ["فلسفي", "فلسفي"], ["طبي", "طبي/عصبي"], ["معرفي", "معرفي/نفسي"], ["اجتماعي", "اجتماعي"]
    ];
    const debates = D.debates.map((d, i) => `<div class="card">
      <span class="card-num">${ar(i + 1)}</span>
      <h3>${d.title}</h3>
      <p class="tiny" style="color:var(--gold);margin-bottom:8px">${d.who}</p>
      <p class="small muted">${d.body}</p>
    </div>`).join("");
    return `
      ${sectionHead("المعرفة · النظريات",
        "النظريات: من <em>اللوح الشمعي</em> إلى <em>خلايا الأثر</em>",
        "خط زمني يحاول أن يكون منصفًا: ما قاله القدماء بلغتهم، وما أثبته المحدثون بأدواتهم، وأين يلتقيان وأين يفترقان.")}
      <div class="filters" role="group" aria-label="تصفية النظريات">
        <span class="filter-label">تصفية:</span>
        ${filters.map(([v, l]) => `<button class="chip ${v === "all" ? "active" : ""}" data-tfilter="${v}">${l}</button>`).join("")}
        <span class="tiny muted" id="theoryCount" style="margin-inline-start:auto"></span>
      </div>
      <div class="timeline" id="theoryList"></div>

      <section class="mt3">
        <header class="section-head">
          <div class="kicker">سؤال فلسفي</div>
          <h2>هل النسيان نقيصةٌ أم وظيفة؟</h2>
          <p class="lead">ثلاثة مواقف تختصر جدلًا يمتد من أوغسطين إلى علم الأعصاب اليوم.</p>
        </header>
        <div class="grid g3">${debates}</div>
      </section>

      <div class="callout mt3"><strong>كيف تقرأ الخط الزمني؟</strong> التواريخ ميلادية وتقريبية، ووُضعت الأفكار في سياقها لا بمنطق «من سبق اكتشف». كثير من حدوس القدماء صحيح في جوهره، وكثير من تفاصيلهم لم يصمد للتجربة.</div>
    `;
  }

  function initTheories(root) {
    const listEl = root.querySelector("#theoryList");
    const countEl = root.querySelector("#theoryCount");
    let filter = "all";
    function matches(t) {
      if (filter === "all") return true;
      if (filter === "ancient" || filter === "modern") return t.era === filter;
      if (filter === "طبي") return t.type === "طبي" || t.type === "عصبي";
      if (filter === "معرفي") return t.type === "معرفي" || t.type === "نفسي";
      return t.type === filter;
    }
    function apply() {
      const items = D.theories.filter(matches);
      listEl.innerHTML = items.map(theoryHtml).join("");
      countEl.textContent = ar(items.length) + " من " + ar(D.theories.length) + " محطة";
    }
    root.querySelectorAll("[data-tfilter]").forEach(btn => {
      btn.addEventListener("click", () => {
        filter = btn.getAttribute("data-tfilter");
        root.querySelectorAll("[data-tfilter]").forEach(b => b.classList.toggle("active", b === btn));
        apply();
      });
    });
    apply();
  }

  /* ==========================================================================
     المخ ثلاثي الأبعاد
     ========================================================================== */
  function regionInfoHtml(r, idx, lesionOn) {
    if (!r) {
      return `<div class="region-empty">
        <strong>${T("اختر منطقة", "Choisissez une région")}</strong>
        <p>${T("انقر على رقمٍ على النموذج أو اختر منطقة من القائمة. المناطق العميقة (الحُصين، اللوزة، المهاد…) تظهر عند تفعيل «البنى العميقة».", "Cliquez sur un numéro du modèle ou choisissez une région dans la liste. Les structures profondes (hippocampe, amygdale, thalamus…) apparaissent avec « Structures profondes ».")}</p>
        <div class="facts">
          <div class="fact"><b>${T("سطحية", "Superficielles")}</b><span>${T("القشرة: الجبهية، الصدغية، الجدارية، القذالية، المخيخ، جذع الدماغ.", "Cortex : frontal, temporal, pariétal, occipital, cervelet, tronc cérébral.")}</span></div>
          <div class="fact"><b>${T("عميقة", "Profondes")}</b><span>${T("الحُصين، القشرة الأنفية، اللوزة، المهاد، العقد القاعدية.", "Hippocampe, cortex entorhinal, amygdale, thalamus, ganglions de la base.")}</span></div>
        </div>
        <p class="lesion-hint" style="margin-top:10px">${T('لتجربة <b>محاكاة إصابة</b> منطقة وأعراضها: اختر منطقة ثم اضغط «محاكاة إصابة».', 'Pour essayer une <b>simulation de lésion</b> et ses symptômes : choisissez une région puis appuyez sur « Simulation de lésion ».')}</p>
      </div>`;
    }
    const lesion = I.lesion(r.id);
    const sep = T("، ", ", ");
    const lesionBox = lesion ? `<div class="lesion-box${lesionOn ? " on" : ""}">
        <div class="lesion-head">
          <span class="lesion-tag"><span aria-hidden="true">⚡</span> ${T("محاكاة إصابة", "Simulation de lésion")}</span>
          <button class="btn btn-sm lesion-toggle${lesionOn ? "" : " btn-primary"}" type="button" data-lesion-toggle aria-pressed="${lesionOn ? "true" : "false"}">${lesionOn ? T("إيقاف المحاكاة", "Arrêter la simulation") : T("محاكاة إصابة هذه المنطقة", "Simuler une lésion de cette région")}</button>
        </div>
        ${lesionOn ? `
          <strong class="lesion-title">${lesion.title}</strong>
          <p class="lesion-sub">${T("الأعراض المتوقعة عند إصابة هذه المنطقة (محاكاة تعليمية):", "Symptômes attendus en cas de lésion de cette région (simulation pédagogique) :")}</p>
          <ul class="lesion-symptoms">${lesion.symptoms.map(s => `<li>${s}</li>`).join("")}</ul>
          <div class="facts">
            <div class="fact"><b>${T("الوظائف المتأثرة", "Fonctions touchées")}</b><span>${lesion.affected.join(sep)}</span></div>
            <div class="fact"><b>${T("ما قد يُحفظ", "Ce qui peut être préservé")}</b><span>${lesion.spared}</span></div>
          </div>
          <p class="lesion-note"><b>${T("ملاحظة علمية:", "Note scientifique :")}</b> ${lesion.note}</p>
          <p class="lesion-disclaimer">${T("محاكاة تعليمية مبسّطة: الأعراض تختلف حسب حجم الإصابة وموضعها وجانبها، وهي ليست تشخيصًا طبيًا.", "Simulation pédagogique simplifiée : les symptômes varient selon la taille, le siège et le côté de la lésion ; ce n'est pas un diagnostic médical.")}</p>` : `<p class="lesion-hint">${T("شغّل المحاكاة لترى المنطقة «مصابة» على النموذج، مع الأعراض المتوقعة والوظائف المتأثرة وما قد يُحفظ.", "Lancez la simulation pour voir la région « lésée » sur le modèle, avec les symptômes attendus, les fonctions touchées et ce qui peut être préservé.")}</p>`}
      </div>` : "";
    return `<h3>${r.name}</h3>
      <div class="en">${r.en} · ${T("منطقة", "région")} ${ar(idx)}</div>
      <p>${r.summary}</p>
      <div class="tag-row">${r.memory.map(m => `<span class="tag teal">${m}</span>`).join("")}</div>
      <div class="facts">
        <div class="fact"><b>${T("الوظائف", "Fonctions")}</b><span>${r.functions.join(sep)}</span></div>
        <div class="fact"><b>${T("أمراض مرتبطة", "Maladies associées")}</b><span>${r.diseases.join(sep)}</span></div>
      </div>
      <div class="callout teal" style="margin-bottom:0">${r.fact}</div>
      ${lesionBox}`;
  }

  function brainView() {
    const list = D.regions.map((r, i) => {
      const rr = I.region(r.id);
      return `<button class="region-btn" data-region="${r.id}" type="button">
        <span class="swatch" style="background:${r.color}"></span>
        <span class="ar">${rr.name}</span>
        <span class="en">${ar(i + 1)}${r.deep ? T(" · عميق", " · profond") : ""}</span>
      </button>`;
    }).join("");
    const mapCards = [
      [T("عرضية", "Épisodique"), T("الحُصين + القشرة الأنفية", "Hippocampe + cortex entorhinal"), T("أحداث الحياة وسياقها", "Événements de la vie et leur contexte")],
      [T("دلالية", "Sémantique"), T("الفص الصدغي والقشرة", "Lobe temporal et cortex"), T("المعاني والحقائق", "Significations et faits")],
      [T("إجرائية", "Procédurale"), T("المخيخ + العقد القاعدية", "Cervelet + ganglions de la base"), T("المهارات والعادات", "Habiletés et habitudes")],
      [T("عاملة", "De travail"), T("الجبهية + الجدارية", "Frontal + pariétal"), T("المعالجة الآنية", "Traitement immédiat")],
      [T("انفعالية", "Émotionnelle"), T("اللوزة + الحُصين", "Amygdale + hippocampe"), T("شحنة الذكرى وقوتها", "Charge du souvenir et sa force")]
    ].map(m => `<div class="card"><h3 style="font-size:1rem">${m[0]}</h3><p class="small" style="color:var(--gold-2);margin-bottom:4px">${m[1]}</p><p class="small muted" style="margin:0">${m[2]}</p></div>`).join("");

    return `
      ${sectionHead(T("المخ · مخطط تفاعلي", "Cerveau · schéma interactif"),
        T("المخ التشريحي ثلاثي الأبعاد و<em>مناطق الذاكرة</em>", "Cerveau anatomique 3D et <em>régions de la mémoire</em>"),
        T("نموذج تشريحي واقعي المظهر للدماغ يمكنك تدويره وتكبيره. اختر منطقة من القائمة أو انقر على أرقامها لترى وظيفتها ودورها في الذاكرة، ثم شغّل «محاكاة إصابة» لترى المنطقة مصابة والأعراض الناتجة عن تلفها.", "Modèle anatomique réaliste du cerveau, à faire tourner et à agrandir. Choisissez une région dans la liste ou cliquez sur ses numéros pour voir sa fonction et son rôle dans la mémoire, puis lancez « Simulation de lésion » pour voir la région lésée et les symptômes qui en résultent."))}
      <div class="brain-layout">
        <div class="brain-panel card">
          <div class="brain-toolbar">
            <button class="tool-btn on" data-brain="auto" type="button" aria-pressed="true">↻ ${T("تدوير تلقائي", "Rotation auto")}</button>
            <button class="tool-btn" data-brain="deep" type="button" aria-pressed="false">◉ ${T("البنى العميقة", "Structures profondes")}</button>
            <button class="tool-btn lesion-tool" data-brain="lesion" type="button" aria-pressed="false" title="${T("محاكاة إصابة المنطقة المختارة وعرض الأعراض الناتجة", "Simuler une lésion de la région choisie et afficher les symptômes")}">⚡ ${T("محاكاة إصابة", "Simulation de lésion")}</button>
            <span class="tool-sep"></span>
            <button class="tool-btn" data-brain="zoomIn" type="button" aria-label="${T("تكبير", "Zoom avant")}">＋</button>
            <button class="tool-btn" data-brain="zoomOut" type="button" aria-label="${T("تصغير", "Zoom arrière")}">－</button>
            <button class="tool-btn" data-brain="reset" type="button">⟲ ${T("إعادة الضبط", "Réinitialiser")}</button>
          </div>
          <div class="brain-canvas-wrap">
            <canvas id="brainCanvas" aria-label="${T("نموذج تشريحي ثلاثي الأبعاد تفاعلي للمخ ومناطق الذاكرة", "Modèle anatomique 3D interactif du cerveau et des régions de la mémoire")}"></canvas>
            <span class="brain-hint">${T("اسحب للتدوير · عجلة للتقريب · انقر على رقم", "Glissez pour tourner · molette pour zoomer · cliquez sur un numéro")}</span>
          </div>
          <div class="brain-legend">
            <span><i style="background:#d9b370"></i>${T("سطحية", "Superficielles")}</span>
            <span><i style="background:#5fd6c6"></i>${T("حُصين/أنفي", "Hippocampe/entorhinal")}</span>
            <span><i style="background:#e69090"></i>${T("لوزة", "Amygdale")}</span>
            <span><i style="background:#a99bff"></i>${T("مناطق القشرة", "Régions corticales")}</span>
            <span><i style="background:#7ed6a5"></i>${T("مخيخ", "Cervelet")}</span>
            <span><i style="background:#f0c987"></i>${T("مهاد/عقد قاعدية", "Thalamus/ganglions")}</span>
            <span><i style="background:#ff6262"></i>${T("إصابة (محاكاة)", "Lésion (simulation)")}</span>
          </div>
        </div>
        <aside class="brain-side">
          <div class="card" style="padding:12px">
            <div class="tiny muted" style="padding:4px 6px 8px">${T("مناطق الذاكرة — ", "Régions de la mémoire — ")}${ar(D.regions.length)}</div>
            <div class="region-list" id="regionList">${list}</div>
          </div>
          <div class="card region-info" id="regionInfo">${regionInfoHtml(null, 0, false)}</div>
        </aside>
      </div>

      <section class="mt3">
        <header class="section-head">
          <div class="kicker">${T("ربط", "Lien")}</div>
          <h2>${T("من نظام الذاكرة إلى منطقته", "Du système de mémoire à sa région")}</h2>
        </header>
        <div class="grid g3">${mapCards}</div>
      </section>

      <div class="callout mt3"><strong>${T("حدود النموذج:", "Limites du modèle :")}</strong> ${T("الشكل التشريحي تقريبي لأغراض تعليمية، والمناطق موزّعة على شبكات منتشرة وليست «صناديق» منفصلة؛ الذاكرة وظيفة الشبكة كلها لا خزانة في بقعة واحدة. و«محاكاة الإصابة» تبسّط أعراض آفة موضعية، بينما تختلف الأعراض سريريًا حسب حجم التلف وجانبه وامتداده.", "La forme anatomique est approximative et pédagogique ; les régions sont réparties sur des réseaux diffus et ne sont pas des « boîtes » séparées : la mémoire est une fonction de tout le réseau, non un coffre en un seul endroit. La « simulation de lésion » simplifie les symptômes d'une lésion focale, qui varient en clinique selon la taille, le côté et l'étendue.")}</div>
    `;
  }

  function initBrain(root) {
    const canvas = root.querySelector("#brainCanvas");
    const listEl = root.querySelector("#regionList");
    const infoEl = root.querySelector("#regionInfo");
    const buttons = Array.from(root.querySelectorAll(".region-btn"));
    const tool = (name) => root.querySelector(`[data-brain="${name}"]`);
    let selected = null;
    let brain = null;
    let lesionOn = false;

    function renderInfo() {
      const idx = D.regions.findIndex(r => r.id === selected);
      infoEl.innerHTML = regionInfoHtml(idx >= 0 ? I.region(selected) : null, idx + 1, lesionOn && idx >= 0);
    }

    function selectRegion(id, fromEngine) {
      const idx = D.regions.findIndex(r => r.id === id);
      if (idx < 0) return;
      const r = D.regions[idx];
      selected = id;
      if (r.deep && brain && !brain.isDeep()) {
        brain.setDeep(true);
        tool("deep").classList.add("on");
        tool("deep").setAttribute("aria-pressed", "true");
      }
      if (brain) {
        brain.setSelected(id);
        brain.setLesion(lesionOn ? id : null);
      }
      buttons.forEach(b => b.classList.toggle("active", b.getAttribute("data-region") === id));
      renderInfo();
      if (!fromEngine && brain) {
        // تمرير القائمة لأعلى فقط عند التغيير
      }
    }

    function syncLesionButton() {
      const btn = tool("lesion");
      if (!btn) return;
      btn.classList.toggle("on", lesionOn);
      btn.setAttribute("aria-pressed", lesionOn ? "true" : "false");
    }

    function setLesionMode(on) {
      lesionOn = !!on;
      syncLesionButton();
      if (lesionOn && !selected) {
        // ابدأ بمثال الحُصين: أشهر آفة تصيب الذاكرة
        selectRegion("hippocampus");
      } else if (selected) {
        if (brain) brain.setLesion(lesionOn ? selected : null);
        renderInfo();
      } else {
        renderInfo();
      }
      if (lesionOn && window.matchMedia("(max-width: 1100px)").matches) {
        const r = infoEl.getBoundingClientRect();
        if (r.top > window.innerHeight - 120) infoEl.scrollIntoView({ block: "nearest" });
      }
    }

    brain = ZN.brain3d.create(canvas, {
      detail: 1,
      autoRotate: true,
      onSelect: (id) => selectRegion(id, true)
    });
    currentBrain = brain;

    buttons.forEach(b => b.addEventListener("click", () => selectRegion(b.getAttribute("data-region"))));

    tool("auto").addEventListener("click", () => {
      const on = !brain.isAutoRotate();
      brain.setAutoRotate(on);
      tool("auto").classList.toggle("on", on);
      tool("auto").setAttribute("aria-pressed", on ? "true" : "false");
    });
    tool("deep").addEventListener("click", () => {
      const on = !brain.isDeep();
      brain.setDeep(on);
      tool("deep").classList.toggle("on", on);
      tool("deep").setAttribute("aria-pressed", on ? "true" : "false");
    });
    tool("lesion").addEventListener("click", () => setLesionMode(!lesionOn));
    tool("zoomIn").addEventListener("click", () => brain.zoomBy(1.14));
    tool("zoomOut").addEventListener("click", () => brain.zoomBy(1 / 1.14));
    tool("reset").addEventListener("click", () => {
      brain.resetView();
      brain.setSelected(selected);
      brain.setLesion(lesionOn ? selected : null);
    });

    // زر «محاكاة إصابة» داخل بطاقة المنطقة (تفويض الأحداث بعد كل إعادة رسم للبطاقة)
    infoEl.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("[data-lesion-toggle]") : null;
      if (!btn) return;
      setLesionMode(!lesionOn);
      const nb = infoEl.querySelector("[data-lesion-toggle]");
      if (nb) nb.focus({ preventScroll: true });
    });

    if (incomingFocus && D.regions.some(r => r.id === incomingFocus.id)) {
      selectRegion(incomingFocus.id);
    }
  }

  /* ==========================================================================
     أمراض الذاكرة
     ========================================================================== */
  const DISEASE_CATS = [
    ["all", "الكل"], ["تنكسي", "تنكسي"], ["وعائي", "وعائي"], ["أيضي", "أيضي"],
    ["نفسي", "نفسي"], ["عصبي", "عصبي"], ["رضحي", "رضحي"], ["حدّي", "حدّي"], ["أخرى", "أخرى"]
  ];

  function diseaseCard(d) {
    return `<article class="disease-card" data-cats="${d.cat}" data-focus-id="${d.id}">
      <h3>${d.name} ${diseaseBadge(d.badge)}</h3>
      <div class="en">${d.en} · ${d.severity || ""}</div>
      <p class="small" style="color:var(--ink-soft)">${d.summary}</p>
      <div class="tag-row" style="margin-top:6px">${d.regions.map(r => `<span class="tag">${r}</span>`).join("")}</div>
      <div class="more" style="margin-top:10px">
        <p><b>الأعراض:</b> ${d.symptoms.join("، ")}.</p>
      </div>
      <details>
        <summary>الآلية، التشخيص، العلاج</summary>
        <div class="more">
          <p><b>الآلية:</b> ${d.mechanism}</p>
          <p><b>التشخيص:</b> ${d.diagnosis}</p>
          <p><b>العلاج:</b> ${d.treatment}</p>
          <p><b>المسار:</b> ${d.prognosis}</p>
          <p><b>لا تنسَ:</b> ${d.note}</p>
        </div>
      </details>
    </article>`;
  }

  function diseasesView() {
    const myths = D.myths.map(m => `<div class="card">
      <div class="tag-row" style="margin:0 0 8px"><span class="tag rose">خرافة</span></div>
      <p class="small" style="color:var(--ink)"><strong>${m.myth}</strong></p>
      <div class="tag-row" style="margin:10px 0 6px"><span class="tag teal">تصحيح</span></div>
      <p class="small muted" style="margin:0">${m.truth}</p>
    </div>`).join("");

    return `
      ${sectionHead("المخ · المرض",
        "أمراض الذاكرة: من <em>النسيان العابر</em> إلى <em>الخرف</em>",
        "ليس كل نسيان مرضًا، وليس كل خرف ألزهايمر. هنا خريطة للحالات التي تصيب الذاكرة: آليتها، مناطقها، أعراضها، وكيف تُشخَّص وتُعالَج.")}
      <div class="callout teal"><strong>قراءة سريعة:</strong> الخرف ليس تشخيصًا واحدًا بل متلازمة لها أسباب كثيرة؛ بعضها تنكسي لا يُشفى، وبعضها قابل للعلاج تمامًا (نقص B12، الدرق، الاكتئاب، انقطاع النفس النومي).</div>
      <div class="filters" role="group" aria-label="تصفية الأمراض">
        <span class="filter-label">تصنيف:</span>
        ${DISEASE_CATS.map(([v, l]) => `<button class="chip ${v === "all" ? "active" : ""}" data-dfilter="${v}">${l}</button>`).join("")}
        <span class="tiny muted" id="diseaseCount" style="margin-inline-start:auto"></span>
      </div>
      <div class="grid g2" id="diseaseList">${D.diseases.map(diseaseCard).join("")}</div>

      <section class="mt3">
        <header class="section-head">
          <div class="kicker">تصحيح</div>
          <h2>خرافات شائعة عن الذاكرة</h2>
        </header>
        <div class="grid g2">${myths}</div>
      </section>

      <div class="callout rose mt3"><strong>علامات تستدعي تقييمًا عاجلًا:</strong> بداية مفاجئة، ضعف شقّي، فقدان وعي، صداع شديد جديد، أو حمى مع تشوش. راجع قسم «النسيان والأعراض» للتفصيل.</div>
    `;
  }

  function initDiseases(root) {
    const cards = Array.from(root.querySelectorAll("#diseaseList .disease-card"));
    const countEl = root.querySelector("#diseaseCount");
    const matches = (d, f) => {
      if (f === "all") return true;
      return d.cat.split("/").includes(f);
    };
    function apply(f) {
      let shown = 0;
      D.diseases.forEach((d, i) => {
        const ok = matches(d, f);
        cards[i].classList.toggle("hidden", !ok);
        if (ok) shown++;
      });
      countEl.textContent = ar(shown) + " من " + ar(D.diseases.length) + " حالة";
    }
    root.querySelectorAll("[data-dfilter]").forEach(btn => {
      btn.addEventListener("click", () => {
        root.querySelectorAll("[data-dfilter]").forEach(b => b.classList.toggle("active", b === btn));
        apply(btn.getAttribute("data-dfilter"));
      });
    });
    apply("all");
  }

  /* ==========================================================================
     النسيان والأعراض
     ========================================================================== */
  function forgettingView() {
    const mechanisms = D.forgetting.mechanisms.map(m => `<div class="card">
      <div class="card-top">
        <div class="card-ico">${m.icon}</div>
        <span class="tiny muted" style="direction:ltr">${m.en}</span>
      </div>
      <h3>${m.name}</h3>
      <p class="small muted">${m.desc}</p>
      <p class="tiny" style="color:var(--gold-2);margin:0"><strong>مثال:</strong> ${m.example}</p>
    </div>`).join("");

    const causes = D.forgetting.causes.map(g => `<div class="card">
      <div class="card-top">
        <div class="card-ico">${g.icon}</div>
        <span class="tag ${g.tone}">${g.items.length} عوامل</span>
      </div>
      <h3>${g.title}</h3>
      <div class="kv" style="margin-top:10px">
        ${g.items.map(it => `<div style="flex-direction:column;gap:1px"><b>${it.t}</b><span class="muted">${it.d}</span></div>`).join("")}
      </div>
    </div>`).join("");

    const tableRows = D.forgetting.normalVsPath.map(r => `<tr><th scope="row" style="color:var(--ink-soft);background:transparent;font-size:.8rem;white-space:nowrap">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("");

    const checks = D.forgetting.warningSigns.map((s, i) => `<label class="check-item"><input type="checkbox" data-sign="${i}"><span>${s}</span></label>`).join("");
    const reds = D.forgetting.redFlags.map(r => `<li>${r}</li>`).join("");

    return `
      ${sectionHead("النسيان · الأسباب والأعراض",
        "لماذا ننسى؟ <em>آليات</em> النسيان وأسبابه وأعراضه",
        "النسيان ظاهرة طبيعية بقدر ما قد يكون عرضًا. نفصل هنا بين الآليات المعرفية-العصبية التي تفسّره، والأسباب القابلة للعلاج، والعلامات التي تستدعي طبيبًا.")}
      <header class="section-head">
        <div class="kicker">أولًا · الآليات</div>
        <h2>سبع مقاربات لتفسير النسيان</h2>
      </header>
      <div class="grid g3">${mechanisms}</div>

      <header class="section-head mt3">
        <div class="kicker">ثانيًا · الأسباب</div>
        <h2>أسباب النسيان في الحياة اليومية والعيادة</h2>
        <p class="lead">ليست الأسباب متساوية: بعضها طبيعي عابر، وبعضها علامة مرض يحتاج تقييمًا. غالبًا تتداخل عدة أسباب عند الشخص نفسه.</p>
      </header>
      <div class="grid g2">${causes}</div>

      <header class="section-head mt3">
        <div class="kicker">ثالثًا · الفرق</div>
        <h2>نسيان طبيعي أم خلل يستدعي تقييمًا؟</h2>
      </header>
      <div class="table-wrap">
        <table>
          <thead><tr><th>المعيار</th><th>نسيان طبيعي مرتبط بالعمر/الانشغال</th><th>خلل يستدعي التقييم</th></tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>

      <header class="section-head mt3">
        <div class="kicker">رابعًا · مسح ذاتي</div>
        <h2>عشر علامات إنذار للخرف</h2>
        <p class="lead">هذه قائمة توعوية لا أداة تشخيص. ضع علامة أمام ما تنطبق عليك أو على قريب لك بشكل <strong>جديد ومستمر</strong>، ثم اقرأ الإرشاد أسفلها.</p>
      </header>
      <div class="grid g2" style="align-items:start">
        <div class="card">
          <div class="checklist" id="warningList">${checks}</div>
          <div class="check-count">
            <span class="muted small">العلامات المحددة: <strong id="checkCount" style="color:var(--gold-2);font-size:1.15rem">٠</strong> / ١٠</span>
            <button class="btn btn-sm" id="checkReset" type="button">مسح التحديد</button>
          </div>
          <div class="callout teal" id="checkMsg" style="margin-bottom:0">حدّد ما ينطبق لترى الإرشاد المناسب. لا تُخزَّن إجاباتك ولا تُرسل لأي جهة.</div>
        </div>
        <div class="card" style="border-color:color-mix(in srgb, var(--rose) 45%, transparent);background:linear-gradient(170deg, var(--panel-2), var(--panel))">
          <div class="tag-row" style="margin-top:0"><span class="tag rose">علامات حمراء — اطلب رعاية عاجلة</span></div>
          <h3 class="mt1">حين لا يكون الأمر «نسيانًا عاديًا»</h3>
          <ul class="small muted" style="line-height:1.9">${reds}</ul>
          <p class="tiny muted" style="margin-bottom:0">العلامات الحمراء تعني تقييمًا طبيًا فوريًا، وليس انتظارًا. في حالات السكتة (ضعف مفاجئ، اضطراب كلام، تدلي وجه) اتصل بالإسعاف.</p>
        </div>
      </div>

      <div class="callout mt3"><strong>مبدأ عملي:</strong> اسأل دائمًا: هل النسيان <em>جديد</em>؟ هل <em>يتفاقم</em>؟ هل <em>يعيق</em> الحياة؟ إن كانت الإجابات نعم، فالتقييم الطبي هو الخطوة الأولى — وهو ليس حكمًا نهائيًا بل بداية لاستبعاد الأسباب القابلة للعلاج.</div>
    `;
  }

  function initForgetting(root) {
    const inputs = Array.from(root.querySelectorAll("#warningList input"));
    const countEl = root.querySelector("#checkCount");
    const msgEl = root.querySelector("#checkMsg");
    function update() {
      const n = inputs.filter(i => i.checked).length;
      countEl.textContent = ar(n);
      if (n === 0) {
        msgEl.innerHTML = "حدّد ما ينطبق لترى الإرشاد المناسب. لا تُخزَّن إجاباتك ولا تُرسل لأي جهة.";
      } else if (n <= 2) {
        msgEl.innerHTML = "<strong>علامة أو علامتان:</strong> قد تكون مرتبطة بإجهاد أو نوم أو قلق أو دواء. راقبها أسبوعين، حسّن النوم، وراجع الطبيب إن استمرت أو أقلقتك.";
      } else if (n <= 5) {
        msgEl.innerHTML = "<strong>عدة علامات:</strong> يُنصح بمراجعة طبيب الأسرة أو طبيب أعصاب لتقييم معرفي وتدقيق في الأدوية والأسباب القابلة للعلاج. لا يعني هذا تشخيص خرف.";
      } else {
        msgEl.innerHTML = "<strong>علامات كثيرة ومؤثرة:</strong> يُستحسن تقييم طبي شامل قريب، مع مرافق يعرف روتينك اليومي. التقييم المبكر يفتح باب التدخل والرعاية.";
      }
    }
    inputs.forEach(i => i.addEventListener("change", update));
    root.querySelector("#checkReset").addEventListener("click", () => { inputs.forEach(i => { i.checked = false; }); update(); });
  }

  /* ==========================================================================
     التشخيص والعلاج
     ========================================================================== */
  function evidenceBadge(ev) { return evBadge(ev); }

  function clinicView() {
    const tabs = [
      ["dx-old", "التشخيص قديمًا"],
      ["dx-new", "التشخيص حديثًا"],
      ["tx-old", "العلاج قديمًا"],
      ["tx-new", "العلاج حديثًا"],
      ["future", "الوقاية والمستقبل"]
    ];

    const dxOld = `
      <div class="grid g2">
        ${D.clinic.ancientDiagnosis.map((d, i) => `<div class="card">
          <span class="card-num">${ar(i + 1)}</span>
          <div class="tag-row" style="margin:0 0 8px"><span class="tag gold">${d.who}</span></div>
          <h3>${d.title}</h3>
          <p class="small muted">${d.body}</p>
        </div>`).join("")}
      </div>
      <div class="callout rose mt3"><strong>حدود المنهج القديم:</strong> ${D.clinic.ancientLimits}</div>`;

    const dxNew = `
      <div class="timeline">
        ${D.clinic.modernSteps.map(s => `<div class="tl-item modern">
          <div class="tl-year">الخطوة ${s.step}</div>
          <h3>${s.title}</h3>
          <p>${s.body}</p>
        </div>`).join("")}
      </div>
      <h3 class="mt2">أدوات التشخيص الشائعة</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>الأداة</th><th>ما تقيسه</th><th>المدة</th><th>ملاحظة</th></tr></thead>
          <tbody>${D.clinic.testsTable.map(r => `<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td style="white-space:nowrap">${r[2]}</td><td>${r[3]}</td></tr>`).join("")}</tbody>
        </table>
      </div>
      <div class="callout teal mt2"><strong>القاعدة الذهبية:</strong> لا يُثبَّت تشخيص خرف تنكسي قبل استبعاد الأسباب القابلة للعلاج (فيتامينات، درق، اكتئاب، نوم، أدوية، استسقاء ضاغط) وتقييم الأثر الوظيفي.</div>`;

    const txOld = `
      <div class="grid g2">
        ${D.clinic.ancientTreatments.map(t => `<div class="card">
          <div class="card-top"><div class="card-ico">✤</div>${evidenceBadge(t.evidence)}</div>
          <h3>${t.name}</h3>
          <p class="small muted">${t.desc}</p>
          <p class="tiny" style="color:var(--gold-2);margin:0"><strong>قراءة نقدية:</strong> ${t.note}</p>
        </div>`).join("")}
      </div>
      <div class="split mt3">
        <div class="card">
          <h3>ما يمكن الاحتفاظ به</h3>
          <ul class="small muted">
            <li>النوم والغذاء والحركة وتدبير التوتر: دعائم صحية يتقاطع عليها القديم والحديث.</li>
            <li>التكرار والمراجعة والحفظ الجماعي: شكل مبكر من التكرار المتباعد والاسترجاع.</li>
            <li>الرعاية الروحية والاجتماعية: تدعم المزاج والانتباه، ولا تعالج سببًا عصبيًا.</li>
          </ul>
        </div>
        <div class="card">
          <h3>ما لا يُنصح به</h3>
          <ul class="small muted">
            <li>استعمال الحجامة أو الفصد بدلًا من التقييم الطبي عند أعراض إنذار.</li>
            <li>الأعشاب بلا إشراف مع مضادات التخثر أو أدوية الضغط أو السكر.</li>
            <li>الاعتماد على «مقويات الذاكرة» لعلاج ألزهايمر أو تأخير الخرف.</li>
          </ul>
        </div>
      </div>`;

    const txNew = `
      <h3>الأدوية الحديثة</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>الدواء</th><th>الصنف</th><th>الاستعمال</th><th>ملاحظات</th></tr></thead>
          <tbody>${D.clinic.modernDrugs.map(d => `<tr><td><strong>${d.name}</strong></td><td>${d.cls}</td><td>${d.use}</td><td>${d.note}</td></tr>`).join("")}</tbody>
        </table>
      </div>
      <div class="callout mt2"><strong>حقيقة يجب قولها بوضوح:</strong> لا يوجد حتى اليوم علاج يشفي ألزهايمر. مثبطات الكولينستراز والميمانتين تخفف الأعراض، ومضادات الأميلويد الحديثة (ليكانيماب/دونانيماب) تبطئ التدهور بفارق متواضع في مرضى مختارين بدقة، مع أعباء ومخاطر تستدعي قرارًا طبيًا مشتركًا.</div>
      <h3 class="mt3">التدخلات غير الدوائية</h3>
      <div class="grid g2">
        ${D.clinic.nonPharm.map(n => `<div class="card">
          <h3 style="font-size:1rem">${n.name}</h3>
          <div class="tag-row" style="margin:0 0 8px"><span class="tag teal">${n.use}</span></div>
          <p class="small muted" style="margin:0">${n.note}</p>
        </div>`).join("")}
      </div>`;

    const future = `
      <div class="card">
        <div class="kicker">الوقاية</div>
        <h3>${D.clinic.prevention.title}</h3>
        <div class="pill-row mt1">${D.clinic.prevention.factors.map(f => `<span class="tag gold">${f}</span>`).join("")}</div>
        <p class="small muted mt2" style="margin-bottom:0">${D.clinic.prevention.note}</p>
      </div>
      <div class="grid g2 mt2">
        <div class="card">
          <h3>أبحاث واعدة (قيد الدراسة)</h3>
          <ul class="small muted">${D.clinic.emerging.map(e => `<li>${e}</li>`).join("")}</ul>
        </div>
        <div class="card">
          <h3>ما يمكن فعله اليوم</h3>
          <ul class="small muted">
            <li>نم ٧–٩ ساعات بانتظام وعالج الشخير/انقطاع النفس.</li>
            <li>تحرك ٣٠ دقيقة معظم الأيام.</li>
            <li>اضبط الضغط والسكر والكوليسترول.</li>
            <li>افحص سمعك وبصرك واستخدم المعينات.</li>
            <li>ابقَ اجتماعيًا وتعلّم مهارة جديدة.</li>
            <li>راجع أدويتك مع طبيبك أو الصيدلي.</li>
            <li>قلّل الكحول والتدخين والسكر المضاف.</li>
          </ul>
        </div>
      </div>`;

    return `
      ${sectionHead("العيادة · التشخيص والعلاج",
        "التشخيص والعلاج: <em>من المزاج</em> إلى <em>المؤشر الحيوي</em>",
        "كيف كان الأطباء القدماء يقرأون النسيان، وكيف يُشخَّص ويُعالج اليوم؟ مقارنة تحفظ للتراث مكانته التاريخية، وللمنهج التجريبي سلطته.")}
      <div class="tabs" role="tablist" aria-label="محاور التشخيص والعلاج">
        ${tabs.map(([id, label], i) => `<button class="tab ${i === 0 ? "active" : ""}" data-ctab="${id}" role="tab" aria-selected="${i === 0 ? "true" : "false"}">${label}</button>`).join("")}
      </div>
      <div data-cpanel="dx-old">${dxOld}</div>
      <div data-cpanel="dx-new" hidden>${dxNew}</div>
      <div data-cpanel="tx-old" hidden>${txOld}</div>
      <div data-cpanel="tx-new" hidden>${txNew}</div>
      <div data-cpanel="future" hidden>${future}</div>
      <div class="callout rose mt3"><strong>تنبيه:</strong> ${D.disclaimer}</div>
    `;
  }

  function initClinic(root) {
    const tabs = Array.from(root.querySelectorAll("[data-ctab]"));
    const panels = Array.from(root.querySelectorAll("[data-cpanel]"));
    function select(id) {
      tabs.forEach(t => {
        const on = t.getAttribute("data-ctab") === id;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      panels.forEach(p => { p.hidden = p.getAttribute("data-cpanel") !== id; });
    }
    tabs.forEach(t => t.addEventListener("click", () => select(t.getAttribute("data-ctab"))));
  }

  /* ==========================================================================
     ذاكرة الصغار
     ========================================================================== */
  function kidCard(k) {
    return `<article class="card k-card" data-era="${k.era}" data-focus-id="${k.id}">
      <div class="card-top">
        <div class="card-ico">${k.icon}</div>
        <div class="tag-row" style="margin:0;justify-content:flex-end">
          <span class="tag ${k.era === "modern" ? "teal" : "gold"}">${k.era === "modern" ? "حديثة" : "كلاسيكية"}</span>
          ${evidenceBadge(k.evidence)}
        </div>
      </div>
      <h3>${k.name}</h3>
      <div class="en" style="font-size:.64rem;color:var(--faint);letter-spacing:.06em;margin:-2px 0 6px;direction:ltr;text-align:right">${k.en}</div>
      <p class="small muted">${k.desc}</p>
      <div class="tag-row">
        <span class="tag">${k.age}</span>
        <span class="tag">⏱ ${k.time}</span>
      </div>
      ${k.caution ? `<p class="tiny" style="color:var(--rose);margin:8px 0 0">⚠ ${k.caution}</p>` : ""}
      <details>
        <summary>كيف تطبّقها؟</summary>
        <div class="more">
          <ol class="small" style="padding-inline-start:1.2em">${k.steps.map(s => `<li>${s}</li>`).join("")}</ol>
          <p class="tiny" style="color:var(--gold-2)"><strong>مثال:</strong> ${k.example}</p>
        </div>
      </details>
    </article>`;
  }

  const PLAN_POOLS = {
    study: [
      ["استرجاع نشط", "أغلق الدفتر واكتب كل ما تتذكره من درس اليوم، ثم افتح وصحّح بلون آخر."],
      ["تكرار متباعد", "راجع بطاقات الأمس ٥ دقائق، ثم أضف ٣ بطاقات جديدة لدرس اليوم."],
      ["ترميز مزدوج", "حوّل مفهومًا واحدًا إلى رسم أو مخطط، واشرح الرسم بصوتك."],
      ["قصر الذاكرة", "علّق ٦ عناصر في محطات من البيت، وتجوّل ذهنيًا لاسترجاعها."],
      ["لعبة أسئلة", "اكتب ٥ أسئلة عن درس الأمس، والعبها مسابقة مع أحد أفراد الأسرة."],
      ["تقطيع وقصة", "قسّم قائمة إلى مجموعات، واربط المجموعات بقصة قصيرة مضحكة."],
      ["مراجعة خفيفة ونوم", "مراجعة سريعة ٥ دقائق قبل النوم، ثم نوم مبكر في موعده."]
    ],
    language: [
      ["بطاقات المفردات", "راجع ١٠ بطاقات: انظر للكلمة، قل معناها، ثم اقلب للتأكد."],
      ["ترميز مزدوج", "ارسم كل كلمة جديدة مع معناها، واكتب تحتها جملة قصيرة."],
      ["إيقاع وأغنية", "حوّل عبارات الدرس إلى إيقاع أو أغنية وكررها مع التصفيق."],
      ["تعلم مصغّر", "درس قصير ٥ دقائق عن قاعدة واحدة، ثم ٣ أسئلة تطبيقية."],
      ["علّم غيرك", "اشرح قاعدة اليوم لأخ أصغر أو دمية، بصوت مسموع دون النظر."],
      ["لعبة الأدوار", "حوار قصير في موقف يومي (مخبز، مطار) باستخدام الكلمات الجديدة."],
      ["مراجعة وسبات", "استمع لتسجيل قصير بكلمات الأسبوع، ثم نم مبكرًا."]
    ],
    focus: [
      ["حركة قبل الدراسة", "٥ دقائق قفز أو مشي سريع، ثم ابدأ جلسة قصيرة (٥–١٠ دقائق)."],
      ["تقطيع", "قسّم المهمة الكبيرة إلى ٣ خطوات صغيرة، وابدأ بالأولى فقط."],
      ["لعبة ذاكرة", "جولة سريعة من لعبة مطابقة الأزواج أو تسلسل الألوان."],
      ["تحدٍّ قصير", "اضبط مؤقتًا ٥ دقائق: أنجز أكبر قدر ثم خذ راحة حركة دقيقتين."],
      ["قصر الذاكرة", "ضع ٥ أشياء في محطات، وتدرّب على استرجاعها بالتسلسل."],
      ["لعبة الأسئلة", "مسابقة سريعة مع نقاط بسيطة، والجائزة وقت لعب/قصة."],
      ["استرخاء ونوم", "قراءة هادئة ١٠ دقائق بلا شاشات، ثم نوم في موعد ثابت."]
    ],
    fun: [
      ["لعبة مطابقة", "اصنع ٨ بطاقات من ورق وشارك الأسرة في مطابقة الأزواج."],
      ["قصة وحفظ", "احكِ قصة قصيرة وضع فيها ٥ أشياء لتتذكرها لاحقًا."],
      ["إيقاع", "اختر أغنية وحوّل جدولًا أو أسماء أسبوع إلى كلماتها."],
      ["قصر الذاكرة", "تجوّل في البيت وعلّق صورًا ذهنية للمشتريات في محطات."],
      ["استكشاف", "جولة في الطبيعة أو الحيّ: لاحظ ٥ أشياء ثم ارسمها من الذاكرة."],
      ["لعبة سايمون", "العب تسلسل الألوان مع من في البيت وتحدَّ من يتذكر أطول تسلسل."],
      ["حكاية اليوم", "احكِ ما تعلمته اليوم في ٣ جمل قبل النوم."]
    ]
  };

  function kidsView() {
    const principles = [
      ["الاسترجاع قبل القراءة", "اختبار النفس يقوّي الذاكرة أكثر من إعادة القراءة."],
      ["التباعد أفضل من الحشو", "١٠ دقائق يوميًا أفضل من ساعتين في ليلة الامتحان."],
      ["المعنى يصنع الحفظ", "الصورة والقصة والفهم تمنح الدماغ خطافات للاسترجاع."],
      ["النوم شريك التعلّم", "قلة النوم تهدم نصف ما بُني في النهار."],
      ["الدافعية قبل التقنية", "اللعب والمكافأة والعلاقة الآمنة تفتح باب الانتباه."]
    ].map((p, i) => `<div class="card"><span class="card-num">${ar(i + 1)}</span><h3 style="font-size:1rem">${p[0]}</h3><p class="small muted" style="margin:0">${p[1]}</p></div>`).join("");

    return `
      ${sectionHead("التدريب · الصغار",
        "تنشيط الذاكرة عند الصغار: <em>كلاسيكي</em> و<em>حديث</em>",
        `${ar(D.kids.length)} تقنية مجرّبة لمساعدة الأطفال على الحفظ والفهم، من التسميع والتكرار المتباعد إلى التلعيب والواقع المعزز. مع بيان مستوى الدليل، وخطوات عملية، ومولّد خطة أسبوعية.`)}
      <div class="callout teal"><strong>الفكرة الجامعة:</strong> أفضل تقنية هي التي تجعل الطفل <em>يسترجع</em> و<em>يفهم</em> و<em>ينام</em> — لا التي تجعله يقرأ أكثر. التقنية الحديثة أداة لتسهيل هذه المبادئ، وليست بديلًا عنها.</div>
      <div class="grid g3" style="margin-bottom:26px">${principles}</div>

      <div class="filters" role="group" aria-label="تصفية التقنيات">
        <span class="filter-label">النوع:</span>
        <button class="chip active" data-kfilter="all">الكل</button>
        <button class="chip" data-kfilter="classic">كلاسيكية</button>
        <button class="chip" data-kfilter="modern">حديثة</button>
        <span class="tiny muted" id="kidCount" style="margin-inline-start:auto"></span>
      </div>
      <div class="grid g2" id="kidList">${D.kids.map(kidCard).join("")}</div>

      <section class="mt3" id="planGen">
        <header class="section-head">
          <div class="kicker">أداة</div>
          <h2>مولّد خطة أسبوعية</h2>
          <p class="lead">اختر عمر الطفل وهدفه، واحصل على برنامج أسبوعي قصير (١٠–٢٠ دقيقة يوميًا) يجمع بين الاسترجاع والتكرار المتباعد واللعب.</p>
        </header>
        <div class="card">
          <div class="plan-form">
            <div class="field">
              <label for="planAge">العمر</label>
              <select id="planAge">
                <option value="4-6">٤–٦ سنوات</option>
                <option value="7-9" selected>٧–٩ سنوات</option>
                <option value="10-13">١٠–١٣ سنة</option>
                <option value="14-17">١٤–١٧ سنة</option>
              </select>
            </div>
            <div class="field">
              <label for="planGoal">الهدف</label>
              <select id="planGoal">
                <option value="study" selected>حفظ دراسي ومراجعة</option>
                <option value="language">لغة جديدة ومفردات</option>
                <option value="focus">تركيز وانتباه</option>
                <option value="fun">متعة وتنشيط عام</option>
              </select>
            </div>
            <button class="btn btn-primary" id="planBtn" type="button">ولّد الخطة</button>
          </div>
          <div class="plan-out" id="planOut"></div>
          <p class="tiny muted mt2" style="margin-bottom:0">💡 الخطة إطار مرن؛ عدّلها حسب طاقة الطفل. الأهم هو الانتظام والاسترجاع والنوم الكافي، لا كثرة الأنشطة.</p>
        </div>
      </section>
    `;
  }

  function initKids(root) {
    const cards = Array.from(root.querySelectorAll(".k-card"));
    const countEl = root.querySelector("#kidCount");
    function apply(f) {
      let n = 0;
      cards.forEach(c => {
        const ok = f === "all" || c.getAttribute("data-era") === f;
        c.classList.toggle("hidden", !ok);
        if (ok) n++;
      });
      countEl.textContent = ar(n) + " من " + ar(cards.length) + " تقنية";
    }
    root.querySelectorAll("[data-kfilter]").forEach(btn => {
      btn.addEventListener("click", () => {
        root.querySelectorAll("[data-kfilter]").forEach(b => b.classList.toggle("active", b === btn));
        apply(btn.getAttribute("data-kfilter"));
      });
    });
    apply("all");

    const ageSel = root.querySelector("#planAge");
    const goalSel = root.querySelector("#planGoal");
    const out = root.querySelector("#planOut");
    const days = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
    const ageText = {
      "4-6": "٥–٧ دقائق · جلسة قصيرة جدًا مع حركة",
      "7-9": "٨–١٢ دقيقة · جلستان قصيرتان",
      "10-13": "١٢–١٥ دقيقة · جلسة واحدة",
      "14-17": "٢٠–٣٠ دقيقة · جلستان أو جلسة مع اختبار ذاتي"
    };
    function generate() {
      const pool = PLAN_POOLS[goalSel.value] || PLAN_POOLS.study;
      const age = ageSel.value;
      out.innerHTML = days.map((d, i) => {
        const item = pool[i % pool.length];
        return `<div class="plan-day">
          <b>${d}</b>
          <span><strong>${item[0]}</strong> — ${item[1]}<small>${ageText[age]}${i === 6 ? " · يوم المراجعة الخفيفة" : ""}</small></span>
        </div>`;
      }).join("");
    }
    root.querySelector("#planBtn").addEventListener("click", () => { generate(); toast("جاهزة خطتك الأسبوعية — طبّقها بلطف وانتظام."); });
    generate();
  }

  /* ==========================================================================
     تحفيز الذاكرة (البالغون)
     ========================================================================== */
  function boostView() {
    const cards = D.boost.map(b => `<article class="card b-card" data-ev="${b.ev}">
      <div class="card-top">
        <div class="card-ico">${b.icon}</div>
        <div class="tag-row" style="margin:0;justify-content:flex-end">${evidenceBadge(b.ev)}</div>
      </div>
      <h3>${b.name}</h3>
      <div class="tag-row" style="margin-top:2px"><span class="tag teal">${b.dose}</span></div>
      <p class="small muted mt1">${b.desc}</p>
      <details>
        <summary>كيف تطبّقه عمليًا؟</summary>
        <div class="more">
          <ul class="small" style="padding-inline-start:1.2em">${b.how.map(h => `<li>${h}</li>`).join("")}</ul>
        </div>
      </details>
    </article>`).join("");

    return `
      ${sectionHead("التدريب · البالغون",
        "تحفيز الذاكرة: <em>عادات</em> يستند إليها الدماغ",
        `لا توجد حبة سحرية تصنع ذاكرة خارقة، لكن هناك عادات يجتمع عليها دليل قوي: النوم، الحركة، ضبط الأوعية، الاسترجاع، والانتباه. هذه ${ar(D.boost.length)} تقنية مرتبة بحسب قوة الدليل.`)}
      <div class="callout teal"><strong>كيف تقرأ البطاقات؟</strong> «دليل قوي» يعني تجارب متعددة ومراجعات منهجية؛ «متوسط» يعني أدلة واعدة غير حاسمة؛ «محدود» يعني بيانات أولية أو نظرية. لا تعتمد على مكملات أو تطبيقات «تدريب الدماغ» بدل الأساسيات.</div>
      <div class="filters" role="group" aria-label="تصفية تقنيات التحفيز">
        <span class="filter-label">مستوى الدليل:</span>
        <button class="chip active" data-bfilter="all">الكل</button>
        <button class="chip" data-bfilter="strong">قوي</button>
        <button class="chip" data-bfilter="mid">متوسط</button>
        <span class="tiny muted" id="boostCount" style="margin-inline-start:auto"></span>
      </div>
      <div class="grid g2" id="boostList">${cards}</div>

      <div class="grid g2 mt3">
        <div class="callout" style="margin:0">
          <strong>حول «تدريب الدماغ» الرقمي:</strong> الألعاب المصممة لتحسين الذاكرة تحسّن الأداء في اللعبة نفسها غالبًا، والأدلة على انتقاله إلى الحياة اليومية أو الوقاية من الخرف محدودة. الأنشطة الأكثر فائدة هي المتنوعة والاجتماعية والحركية.
        </div>
        <div class="callout rose" style="margin:0">
          <strong>حول المكملات:</strong> لا يوجد مكمل غذائي مثبت للوقاية من الخرف لدى الأصحاء. الجينكو والميرمية وبعض المضادات التأكسدية أدلتها محدودة أو متضاربة، وقد تتفاعل مع الأدوية. استشر طبيبك قبل أي مكمل.
        </div>
      </div>
    `;
  }

  function initBoost(root) {
    const cards = Array.from(root.querySelectorAll(".b-card"));
    const countEl = root.querySelector("#boostCount");
    function apply(f) {
      let n = 0;
      cards.forEach(c => {
        const ok = f === "all" || c.getAttribute("data-ev") === f;
        c.classList.toggle("hidden", !ok);
        if (ok) n++;
      });
      countEl.textContent = ar(n) + " من " + ar(cards.length) + " تقنية";
    }
    root.querySelectorAll("[data-bfilter]").forEach(btn => {
      btn.addEventListener("click", () => {
        root.querySelectorAll("[data-bfilter]").forEach(b => b.classList.toggle("active", b === btn));
        apply(btn.getAttribute("data-bfilter"));
      });
    });
    apply("all");
  }

  /* ==========================================================================
     الاختبارات
     ========================================================================== */
  const GLOBAL_TESTS = [
    ["Digit Span (WAIS / WISC)", "الذاكرة العاملة اللفظية ومدى الانتباه", "مدى الأرقام"],
    ["Corsi Block-Tapping", "الذاكرة المكانية-البصرية العاملة", "مكعبات كورسي"],
    ["Stroop Color–Word Test", "التثبيط والانتباه الانتقائي", "ستروب الألوان"],
    ["Trail Making Test A/B", "سرعة المعالجة والمرونة الذهنية", "تتبّع المسار A/B"],
    ["N-Back Task", "تحديث الذاكرة العاملة", "اختبار N-Back"],
    ["Go/No-Go Task", "كفّ الاستجابة والانتباه المستمر", "إشارة / كفّ"],
    ["Simple Reaction Time", "سرعة الاستجابة الحركية", "زمن رد الفعل"],
    ["Semantic Verbal Fluency", "الطلاقة اللفظية وسرعة الاسترجاع", "الطلاقة اللفظية"],
    ["RAVLT / Word-List Recall", "تعلّم قائمة كلمات واسترجاعها", "استرجاع الكلمات"],
    ["Paired Associates (WMS)", "الذاكرة الترابطية", "تذكّر أزواج الكلمات"],
    ["Visual Paired Associates", "الذاكرة البصرية الترابطية", "مطابقة الأزواج"],
    ["Simon Sequence Task", "المدى التسلسلي البصري-الحركي", "تسلسل سايمون"]
  ];

  function ageGuideHtml(g) {
    const tests = ZN.tests.list.filter(t => g.id === "all" || (t.ages || []).includes(g.id));
    const rec = (g.focus || []).map(id => ZN.tests.list.find(t => t.id === id)).filter(Boolean);
    const recChips = rec.map(t => `<button type="button" class="chip age-rec" data-test="${t.id}">${t.icon} ${t.name}</button>`).join("");
    const tips = (g.tips || []).map(x => `<li>${x}</li>`).join("");
    return `<div class="age-panel-card">
      <div class="age-panel-head">
        <div>
          <div class="kicker">الفئة المختارة · ${g.range}</div>
          <h3>${g.icon} ${g.title}</h3>
        </div>
        <span class="tag gold">${ar(tests.length)} اختبارًا مناسبًا</span>
      </div>
      <p class="small muted" style="margin:6px 0 12px">${g.lead}</p>
      <div class="age-panel-grid">
        <div>
          <div class="tiny muted" style="margin-bottom:7px">${g.id === "all" ? "الأكثر شيوعًا وطلبًا" : "الأكثر توصية لهذه الفئة"}</div>
          <div class="chip-row">${recChips}</div>
        </div>
        <div>
          <div class="tiny muted" style="margin-bottom:7px">نصائح لتقوية الذاكرة في هذه المرحلة</div>
          <ul class="age-tips">${tips}</ul>
        </div>
      </div>
    </div>`;
  }

  function testsView() {
    const bests = ZN.tests.getBests();
    const groups = ZN.tests.ageGroups || [];
    const cards = ZN.tests.list.map(t => {
      const b = bests[t.id];
      return `<button class="test-card" type="button" data-test="${t.id}" data-ages="${(t.ages || []).join(" ")}">
        <div class="card-top" style="margin:0">
          <span class="ico">${t.icon}</span>
          <span class="rec-badge" hidden>★ الأكثر توصية</span>
          <span class="tag gold">${t.tag}</span>
        </div>
        <h3>${t.name}</h3>
        <p>${t.desc}</p>
        <div class="test-badges">
          <span class="age-pill">${t.ageLabel || "كل الأعمار"}</span>
          ${t.source ? `<span class="src-pill" title="الأصل العلمي">${t.source}</span>` : ""}
        </div>
        <div class="meta">
          <span>⏱ ${t.duration}</span>
          <span class="best">${b ? "أفضل نتيجة: " + b.display : "لم تُجرَ بعد"}</span>
        </div>
      </button>`;
    }).join("");
    const chips = groups.map((g, i) => `<button type="button" class="chip age-chip${i === 0 ? " active" : ""}" data-age-group="${g.id}" aria-pressed="${i === 0}">${g.label} <small>${g.range}</small></button>`).join("");
    const globalRows = GLOBAL_TESTS.map(r => `<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("");

    return `<div id="testSection">
      ${sectionHead("التدريب · اختبارات الذاكرة",
        "اختبارات <em>تقوية الذاكرة</em> حسب العمر",
        `${ar(ZN.tests.list.length)} اختبارًا تفاعليًا قصيرًا مجمّعة حسب الفئة العمرية: اختبارات مستوحاة من مهام معيارية مستخدمة عالميًا في البحث والعيادة (مدى الأرقام، كورسي، ستروب، تتبّع المسار، N-Back، الطلاقة اللفظية…) مع نصائح تدريب مناسبة لكل مرحلة عمرية.`)}
      <div class="callout teal" style="margin-bottom:12px"><strong>قبل أن تبدأ:</strong> اجلس في مكان هادئ، أوقف الإشعارات، وخذ وقتك. هذه الاختبارات <em>تعليمية وتدريبية</em> مستوحاة من اختبارات عالمية، لكنها ليست نسخًا معيارية رسمية، ونتائجها تُحفظ على جهازك فقط، ولا تُغني عن التقييم الطبي أو النفسي-العصبي عند الشك في مشكلة.</div>
      <div class="age-bar" role="group" aria-label="اختر الفئة العمرية">${chips}</div>
      <div id="ageGuide" class="age-guide">${groups.length ? ageGuideHtml(groups[0]) : ""}</div>
      <div class="grid g3" id="testHub" style="margin-top:14px">${cards}</div>
      <div id="testStage" style="margin-top:22px"></div>

      <section class="mt3" id="globalTests">
        <header class="section-head">
          <div class="kicker">المرجع العلمي</div>
          <h2>اختبارات <em>مجرَّبة عالميًا</em> تُستوحى منها هذه النسخ</h2>
          <p class="lead">هذه المهام من الأكثر استخدامًا في أبحاث الذاكرة والانتباه والتقييم النفسي-العصبي. نعرض هنا نسخًا تعليمية مبسّطة منها فقط؛ فالنسخ الرسمية (مثل WAIS/WISC وWMS وMMSE وMoCA) تتطلب مواد مرخّصة وإجراءً موحّدًا ومعايير محلية ومختصًا مدرَّبًا.</p>
        </header>
        <div class="table-wrap">
          <table class="global-tests">
            <thead><tr><th>الاختبار العالمي</th><th>ما يقيسه</th><th>النسخة في التطبيق</th></tr></thead>
            <tbody>${globalRows}</tbody>
          </table>
        </div>
        <div class="callout mt3"><strong>ملاحظة منهجية:</strong> «مجرَّب عالميًا» تعني أن المهمة الأصلية مستخدمة ومُتحقَّق منها في الأدبيات العلمية، وليس أن نتائج هذه النسخة المبسّطة تُقارن بمعايير سريرية. لا تُستخدم لقياس نسبة ذكاء ولا لتشخيص خرف أو فرط حركة أو أي حالة؛ وإذا لاحظت تراجعًا مستمرًا في الذاكرة أو الانتباه فاستشر طبيبًا أو أخصائيًا نفسيًا عصبيًا.</div>
      </section>

      <div class="callout mt3"><strong>لماذا تختلف نتائجك؟</strong> النوم، القلق، الضجيج، والوقت من اليوم تغيّر الأداء المعرفي أكثر مما يغيّره «الذكاء». قِس نفسك في ظروف متقاربة، وركّز على الاتجاه عبر الأسابيع لا على رقم واحد.</div>
    </div>`;
  }

  function setAgeGroup(gid, root) {
    const groups = ZN.tests.ageGroups || [];
    const g = groups.find(x => x.id === gid) || groups[0];
    if (!g) return;
    root.querySelectorAll(".age-chip").forEach(b => {
      const on = b.getAttribute("data-age-group") === g.id;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    root.querySelectorAll("#testHub [data-test]").forEach(card => {
      const ok = g.id === "all" || (card.getAttribute("data-ages") || "").split(" ").includes(g.id);
      card.hidden = !ok;
      const rec = g.id !== "all" && (g.focus || []).includes(card.getAttribute("data-test"));
      card.classList.toggle("rec", rec);
      const badge = card.querySelector(".rec-badge");
      if (badge) badge.hidden = !rec;
    });
    const guide = root.querySelector("#ageGuide");
    if (guide) guide.innerHTML = ageGuideHtml(g);
  }

  function initTests(root) {
    const wrap = root.querySelector("#testSection");
    if (!wrap) return;
    wrap.addEventListener("click", (e) => {
      const ageBtn = e.target.closest ? e.target.closest("[data-age-group]") : null;
      if (ageBtn) { setAgeGroup(ageBtn.getAttribute("data-age-group"), root); return; }
      const testBtn = e.target.closest ? e.target.closest("[data-test]") : null;
      if (testBtn) openTest(testBtn.getAttribute("data-test"), root);
    });
    setAgeGroup("all", root);
  }

  function refreshTestBest(id) {
    const b = ZN.tests.getBests()[id];
    if (!b) return;
    const card = viewRoot.querySelector(`[data-test="${id}"] .best`);
    if (card) card.textContent = "أفضل نتيجة: " + b.display;
  }

  function closeTest(scroll) {
    if (activeTest) { try { activeTest.destroy(); } catch (_) {} activeTest = null; }
    const stage = document.getElementById("testStage");
    if (stage) stage.innerHTML = "";
    if (scroll) {
      const hub = document.getElementById("testHub");
      if (hub) hub.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function openTest(id, root) {
    const meta = ZN.tests.getMeta(id);
    if (!meta) return;
    const stage = document.getElementById("testStage");
    if (!stage) return;
    closeTest(false);
    stage.innerHTML = `<section class="test-shell" aria-label="اختبار ${meta.name}">
      <div class="test-head">
        <button class="btn btn-sm" id="testBack" type="button">→ كل الاختبارات</button>
        <h3>${meta.icon} ${meta.name}</h3>
        <span class="tag">${meta.tag}</span>
      </div>
      <div class="test-body" id="testBody"></div>
    </section>`;
    const body = stage.querySelector("#testBody");
    stage.querySelector("#testBack").addEventListener("click", () => closeTest(true));

    const handle = ZN.tests.run(id, body, {
      onDone: (res) => {
        refreshTestBest(id);
        toast(`انتهى الاختبار: ${res.display}. النتيجة محفوظة على جهازك.`);
      },
      onRestart: () => openTest(id, root),
      onExit: () => closeTest(true)
    });
    activeTest = handle;
    stage.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ==========================================================================
     المنهج والمصادر
     ========================================================================== */
  function methodView() {
    const principles = [
      ["الفصل بين التراث والعلم", "نعرض ما قاله القدماء بوصفه تاريخًا للأفكار، وما يقوله العلم بوصفه معرفة قابلة للاختبار. لا نخلط بينهما ولا نُسقط أحدهما على الآخر."],
      ["هرم الأدلة", "لكل ادعاء علاجي أو تدريبي وسمُ دليل: قوي، متوسط، محدود. لا نقدّم «وصفة» بلا بيان درجة الثقة."],
      ["الاعتراف بحدود المعرفة", "بعض الآليات (كالتوطيد، خلايا الأثر) تأكدت في الحيوان وبشر جزئيًا؛ نذكر ما لا نعرفه ونلوّن اليقين بدرجاته."],
      ["الحياد العلاجي", "لا نروّج لأدوية أو أعشاب أو تطبيقات بعينها. نذكر أمثلة معتمدة أو قيد الدراسة مع مخاطرها وحدودها."],
      ["عدم الإيحاء الطبي", "المحتوى تعليمي؛ لا تشخيص ذاتي ولا وصفات. عندما تظهر علامة حمراء نوجّه إلى الطبيب بوضوح لا إلى مزيد من القراءة."]
    ].map(p => `<div class="card"><h3>${p[0]}</h3><p class="small muted" style="margin:0">${p[1]}</p></div>`).join("");

    const refs = D.references.map(r => `<div class="ref"><div><b>${r.t}</b> — <span>${r.d}</span></div></div>`).join("");

    return `
      ${sectionHead("المرجع",
        "المنهج، <em>المصادر</em>، وحدود التطبيق",
        "هذا التطبيق ليس موسوعة ولا استشارة طبية، بل رحلة تعليمية مركّبة تحاول أن تكون أمينة للتراث وللمنهج العلمي في آن.")}
      <div class="grid g2">${principles}</div>

      <div class="split mt3">
        <div class="card">
          <h3>ما يقدّمه التطبيق</h3>
          <ul class="small muted">
            <li>تعريفات معاصرة وتراثية للمفاهيم المركزية.</li>
            <li>عرض زمني للنظريات مع نقد كل نظرية.</li>
            <li>نموذج ثلاثي الأبعاد تقريبي للمخ ومناطقه.</li>
            <li>أمراض الذاكرة، أسباب النسيان، التشخيص والعلاج قديمًا وحديثًا.</li>
            <li>تقنيات تدريبية للصغار والبالغين بدرجات دليل.</li>
            <li>اختبارات تدريبية وتقييمية للاسترجاع.</li>
          </ul>
        </div>
        <div class="card">
          <h3>ما لا يقدّمه ولا ينبغي أن يُطلب منه</h3>
          <ul class="small muted">
            <li>تشخيصًا طبيًا أو نفسيًا أو نسبة ذكاء معيارية.</li>
            <li>وصفًا دوائيًا أو تجربة علاج بديل عن الطبيب.</li>
            <li>تقييمًا لأداء الشخص في الحياة الواقعية.</li>
            <li>مرجعًا أكاديميًا شاملًا لكل التفاصيل.</li>
          </ul>
        </div>
      </div>

      <header class="section-head mt3">
        <div class="kicker">مرجع</div>
        <h2>مصادر مختارة</h2>
        <p class="lead">قائمة موجزة تجمع أعمالًا تراثية وأخرى حديثة؛ بعضها كتب أكاديمية وبعضها مراجعات ومقالات.</p>
      </header>
      <div class="ref-list">${refs}</div>

      <div class="callout rose mt3"><strong>إخلاء مسؤولية:</strong> ${D.disclaimer}</div>

      <div class="card mt2">
        <div class="kicker">حول التطبيق</div>
        <h3>«ذاكرة ونسيان» — تطبيق ويب تقدمي (PWA)</h3>
        <p class="small muted">يعمل بعد أول زيارة دون اتصال بالإنترنت. تُخزَّن تفضيلاتك ونتائج اختباراتك في التخزين المحلي لمتصفحك فقط، ولا يُرسل أي محتوى إلى خادم. يمكن تثبيته على الجهاز من زر «تثبيت التطبيق» في الأعلى أو من قائمة المتصفح.</p>
        <div class="tag-row">
          <span class="tag">اختصار: Ctrl + K للبحث</span>
          <span class="tag">Esc لإغلاق البحث</span>
          <span class="tag">قابل للطباعة</span>
          <span class="tag">الإصدار ١٫٠٫١٠</span>
        </div>
        <div class="test-actions" style="justify-content:flex-start;margin-top:14px">
          <button class="btn btn-sm" id="printBtn" type="button">🖨 طباعة / حفظ PDF</button>
        </div>
      </div>

      <div class="card credit-card mt2" id="creditCard">
        <div class="kicker">إعداد المشروع</div>
        <h3>مشروع طلبة ثانوية أبي سالم — تجنينت</h3>
        <p class="credit-school">أُعدّ هذا التطبيق بوصفه مشروعًا طلابيًا في ثانوية أبي سالم — تجنينت.</p>
        <div class="credit-row">
          <span class="credit-role">هندسة وإعداد</span>
          <strong class="credit-name">حاج اسماعيل رقية بنت ابراهيم</strong>
        </div>
      </div>
    `;
  }

  function initMethod(root) {
    const btn = root.querySelector("#printBtn");
    if (btn) btn.addEventListener("click", () => window.print());
  }

  /* ==========================================================================
     تشريح الدماغ والأعصاب (المحاكاة والخريطة)
     ========================================================================== */
  function anatomyView() {
    const N = ZN.neuro;
    return `${sectionHead(T(N.txt.kicker.ar, N.txt.kicker.fr), T(N.txt.title.ar, N.txt.title.fr), T(N.txt.lead.ar, N.txt.lead.fr))}
      <div id="anatomyApp" class="anat-app"></div>`;
  }

  function initAnatomy(root) {
    const host = root.querySelector("#anatomyApp");
    if (!host || !ZN.neuroSim) return;
    host.innerHTML = ZN.neuroSim.markup();
    currentAnatomy = ZN.neuroSim.create(host);
  }

  /* ==========================================================================
     الخريطة والتوجيه
     ========================================================================== */
  const VIEWS = {
    home: { render: homeView, init: initHome },
    concepts: { render: conceptsView, init: initConcepts },
    theories: { render: theoriesView, init: initTheories },
    brain: { render: brainView, init: initBrain },
    anatomy: { render: anatomyView, init: initAnatomy },
    diseases: { render: diseasesView, init: initDiseases },
    forgetting: { render: forgettingView, init: initForgetting },
    clinic: { render: clinicView, init: initClinic },
    kids: { render: kidsView, init: initKids },
    boost: { render: boostView, init: initBoost },
    tests: { render: testsView, init: initTests },
    method: { render: methodView, init: initMethod }
  };

  function cleanup() {
    if (activeTest) {
      try { activeTest.destroy(); } catch (_) {}
      activeTest = null;
    }
    if (currentBrain) { currentBrain.destroy(); currentBrain = null; }
    if (currentHeroBrain) { currentHeroBrain.destroy(); currentHeroBrain = null; }
    if (currentAnatomy) { try { currentAnatomy.destroy(); } catch (_) {} currentAnatomy = null; }
  }

  function parseRoute() {
    const h = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
    return VIEWS[h] ? h : "home";
  }

  function render() {
    const route = parseRoute();
    currentRoute = route;
    cleanup();

    const view = VIEWS[route];
    const html = view.render();
    if (I.isFr && LEGACY_ROUTES.includes(route)) {
      viewRoot.innerHTML = `<div class="view" data-view="${route}">
        <div class="legacy-note" lang="fr"><b aria-hidden="true">ℹ</b> ${I.fr.legacy.note}</div>
        <div class="legacy-body" dir="rtl" lang="ar">${html}</div>
      </div>`;
    } else {
      viewRoot.innerHTML = `<div class="view" data-view="${route}">${html}</div>`;
    }
    view.init(viewRoot);

    // التنقل والتلميح
    document.querySelectorAll("#nav a").forEach(a => {
      const on = a.getAttribute("data-route") === route;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    const cname = sectionName(route);
    crumbText.textContent = cname;
    document.title = route === "home"
      ? T("ذاكرة ونسيان — بين الطب والفلسفة", I.fr.titleHome)
      : cname + T(" — ذاكرة ونسيان", " — Mémoire et oubli");
    markVisited(route);
    setSidebar(false);

    // التمرير إلى عنصر محدد بعد البحث
    if (incomingFocus && incomingFocus.id && route !== "brain") {
      const target = viewRoot.querySelector(`[data-focus-id="${incomingFocus.id}"]`);
      if (target) {
        let panel = target.closest("details");
        if (panel) panel.open = true;
        setTimeout(() => {
          const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
          target.classList.add("flash-focus");
          setTimeout(() => target.classList.remove("flash-focus"), 1900);
        }, 80);
      }
    }
    incomingFocus = null;

    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function go(route, focusId) {
    if (!VIEWS[route]) route = "home";
    incomingFocus = focusId ? { id: focusId } : null;
    if (currentRoute === route && location.hash === "#/" + route) {
      render();
    } else {
      if (location.hash === "#/" + route) render();
      else location.hash = "#/" + route;
    }
  }

  window.addEventListener("hashchange", render);
  // اضغط على روابط الهاش العامة (مثل البطاقات) — المتصفح يتولى تغيير الهاش

  /* ==========================================================================
     البحث
     ========================================================================== */
  function normAr(s) {
    return String(s || "").toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  }

  let searchIndex = null;
  function buildSearchIndex() {
    if (searchIndex) return searchIndex;
    const idx = [];
    const add = (type, title, text, route, focusId) => {
      idx.push({ type, title, text, route, focusId, nTitle: normAr(title), nText: normAr(text) });
    };
    const TY = {
      concept: T("مفهوم", "Concept"), theory: T("نظرية", "Théorie"), region: T("منطقة", "Région"),
      disease: T("مرض", "Maladie"), forget: T("آلية نسيان", "Mécanisme d'oubli"), cause: T("سبب نسيان", "Cause d'oubli"),
      drug: T("دواء", "Médicament"), ancient: T("علاج تراثي", "Traitement traditionnel"), nonpharm: T("تدخل غير دوائي", "Approche non médicamenteuse"),
      kid: T("تقنية أطفال", "Technique enfant"), boost: T("تحفيز الذاكرة", "Stimulation cognitive"), myth: T("خرافة/حقيقة", "Mythe/réalité"),
      quiz: T("سؤال", "Question"), part: T("جزء تشريحي", "Partie anatomique"), nt: T("ناقل عصبي", "Neurotransmetteur")
    };
    D.concepts.forEach(c => add(TY.concept, c.term, [c.en, c.short, c.ancient, c.detail, c.example].join(" "), "concepts", c.id));
    D.theories.forEach(t => add(TY.theory, t.title, [t.who, t.year, t.summary, t.idea, t.critique].join(" "), "theories", t.id));
    D.regions.forEach(r => {
      const rr = I.region(r.id) || r;
      add(TY.region, rr.name, [rr.en, rr.summary, rr.functions.join(" "), rr.diseases.join(" ")].join(" "), "brain", r.id);
    });
    D.diseases.forEach(d => add(TY.disease, d.name, [d.en, d.summary, d.symptoms.join(" "), d.mechanism, d.treatment].join(" "), "diseases", d.id));
    D.forgetting.mechanisms.forEach(m => add(TY.forget, m.name, [m.en, m.desc, m.example].join(" "), "forgetting", null));
    D.forgetting.causes.forEach(g => g.items.forEach(it => add(TY.cause, it.t, it.d, "forgetting", null)));
    D.clinic.modernDrugs.forEach(dr => add(TY.drug, dr.name, [dr.cls, dr.use, dr.note].join(" "), "clinic", null));
    D.clinic.ancientTreatments.forEach(t => add(TY.ancient, t.name, [t.desc, t.note].join(" "), "clinic", null));
    D.clinic.nonPharm.forEach(n => add(TY.nonpharm, n.name, [n.use, n.note].join(" "), "clinic", null));
    D.kids.forEach(k => add(TY.kid, k.name, [k.desc, k.example, k.steps.join(" "), k.age].join(" "), "kids", k.id));
    D.boost.forEach(b => add(TY.boost, b.name, [b.desc, b.how.join(" "), b.dose].join(" "), "boost", null));
    D.myths.forEach(m => add(TY.myth, m.myth, m.truth, "diseases", null));
    D.quiz.forEach(q => add(TY.quiz, q.q, q.opts.join(" ") + " " + q.why, "tests", null));
    if (ZN.neuro) {
      ZN.neuro.parts.forEach(p => add(TY.part, I.isFr ? p.fr : p.ar, [p.ar, p.fr, p.descAr, p.descFr, p.fnAr.join(" "), p.fnFr.join(" "), p.clinicAr, p.clinicFr].join(" "), "anatomy", null));
      ZN.neuro.transmitters.forEach(tx => add(TY.nt, I.isFr ? tx.fr : tx.ar, [tx.ar, tx.fr, tx.typeAr, tx.typeFr, tx.receptorAr, tx.receptorFr, tx.descAr, tx.descFr, tx.noteAr, tx.noteFr].join(" "), "anatomy", null));
    }
    searchIndex = idx;
    return idx;
  }

  let searchSel = -1;
  let searchHits = [];

  function openSearch() {
    searchOverlay.hidden = false;
    searchInput.value = "";
    searchSel = -1;
    runSearch("");
    setTimeout(() => searchInput.focus(), 30);
  }
  function closeSearch() {
    searchOverlay.hidden = true;
  }
  function runSearch(q) {
    const idx = buildSearchIndex();
    const nq = normAr(q);
    let hits;
    if (!nq) {
      const defTypes = [T("مفهوم", "Concept"), T("نظرية", "Théorie")];
      hits = idx.filter(x => defTypes.includes(x.type)).slice(0, 8);
    } else {
      const tokens = nq.split(/\s+/).filter(Boolean);
      hits = idx.filter(x => tokens.every(t => x.nTitle.includes(t) || x.nText.includes(t)));
      hits.sort((a, b) => {
        const aT = tokens.every(t => a.nTitle.includes(t)) ? 0 : 1;
        const bT = tokens.every(t => b.nTitle.includes(t)) ? 0 : 1;
        return aT - bT;
      });
      hits = hits.slice(0, 14);
    }
    searchHits = hits;
    searchSel = hits.length ? 0 : -1;

    searchResults.innerHTML = "";
    if (!hits.length) {
      const d = document.createElement("div");
      d.className = "search-empty";
      d.textContent = T("لا نتائج مطابقة. جرّب كلمة أخرى مثل: الحُصين، التداخل، ألزهايمر، التكرار المتباعد…", "Aucun résultat. Essayez un autre mot : hippocampe, interférence, Alzheimer, répétition espacée…");
      searchResults.appendChild(d);
      return;
    }
    hits.forEach((h, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "search-result" + (i === searchSel ? " sel" : "");
      const type = document.createElement("span");
      type.className = "sr-type";
      type.textContent = h.type;
      const txt = document.createElement("span");
      txt.className = "sr-txt";
      txt.textContent = h.title;
      const sub = document.createElement("small");
      sub.textContent = sectionName(h.route) || "";
      b.append(type, txt, sub);
      b.addEventListener("click", () => chooseSearch(i));
      b.addEventListener("mousemove", () => { if (searchSel !== i) { searchSel = i; highlightSearch(); } });
      searchResults.appendChild(b);
    });
  }
  function highlightSearch() {
    const els = Array.from(searchResults.querySelectorAll(".search-result"));
    els.forEach((el, i) => el.classList.toggle("sel", i === searchSel));
    const sel = els[searchSel];
    if (sel) sel.scrollIntoView({ block: "nearest" });
  }
  function chooseSearch(i) {
    const h = searchHits[i];
    if (!h) return;
    closeSearch();
    go(h.route, h.focusId);
  }

  document.getElementById("searchBtn").addEventListener("click", openSearch);
  searchClose.addEventListener("click", closeSearch);
  searchOverlay.addEventListener("click", (e) => { if (e.target === searchOverlay) closeSearch(); });
  searchInput.addEventListener("input", () => runSearch(searchInput.value));
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (searchHits.length) { searchSel = (searchSel + 1) % searchHits.length; highlightSearch(); }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (searchHits.length) { searchSel = (searchSel - 1 + searchHits.length) % searchHits.length; highlightSearch(); }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (searchSel >= 0) chooseSearch(searchSel);
    }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      if (searchOverlay.hidden) openSearch(); else closeSearch();
    } else if (e.key === "Escape") {
      if (!searchOverlay.hidden) closeSearch();
      if (!shareOverlay.hidden) closeShare();
      setSidebar(false);
    }
  });

  /* ==========================================================================
     التثبيت والعمل دون اتصال
     ========================================================================== */
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });
  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      const choice = await deferredPrompt.userChoice;
      if (choice && choice.outcome === "accepted") toast(T("تم تثبيت التطبيق — ستجده على شاشتك الرئيسية.", I.fr.install.accepted));
      else toast(T("لم يتم التثبيت. يمكنك المحاولة من قائمة المتصفح.", I.fr.install.dismissed));
    } catch (_) {}
    deferredPrompt = null;
    installBtn.hidden = true;
  });
  window.addEventListener("appinstalled", () => { installBtn.hidden = true; deferredPrompt = null; toast(T("التطبيق مثبّت الآن.", I.fr.install.installed)); });

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  /* ---------- الإقلاع ---------- */
  if (!location.hash) {
    // لا نغيّر الهاش عند أول تحميل؛ نعرض الرئيسية مباشرة
  }
  updateProgress();
  render();
})();
