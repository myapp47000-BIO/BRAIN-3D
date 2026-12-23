/* ==========================================================================
   ذاكرة ونسيان — اختبارات تقوية الذاكرة حسب العمر
   اختبارات تفاعلية مستوحاة من مهام معيارية مستخدمة عالميًا:
   Digit Span، Corsi، RAVLT، Paired Associates، N-Back، Simon، Visual Pairs،
   Stroop، Trail Making A/B، Go/No-Go، Reaction Time، Verbal Fluency،
   بالإضافة إلى نماذج استدلال واختبار المفاهيم. جميعها نسخ تعليمية مبسّطة.
   ========================================================================== */
(function () {
  "use strict";

  const STORE_KEY = "zn.tests.v1";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const arNum = (n) => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[+d]);
  const normAr = (s) => String(s || "").trim()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ");

  const AGE_GROUPS = [
    {
      id: "all", label: "كل الأعمار", range: "٥–٩٩ سنة", icon: "◎", title: "اختر فئتك العمرية",
      lead: "كل الاختبارات متاحة، لكن الأنسب لكل مرحلة يختلف. اختر فئة عمرية لترى الاختبارات الأكثر توصية لها ونصائح التدريب المناسبة.",
      focus: ["digit", "corsi", "stroop", "nback", "trail", "paired"],
      tips: [
        "قِس نفسك في ظروف متقاربة (نفس الوقت من اليوم، بلا ضجيج) لتكون المقارنة عادلة.",
        "النتيجة للمقارنة الذاتية عبر الأسابيع، لا للحكم على الذكاء.",
        "نم جيدًا قبل الاختبار؛ النوم أهم عامل يومي في الأداء المعرفي."
      ]
    },
    {
      id: "child", label: "الأطفال", range: "٦–١٢ سنة", icon: "◐", title: "أطفال (٦–١٢ سنة)",
      lead: "في هذه المرحلة تنمو الذاكرة العاملة والانتباه بسرعة، واللعب والحركة والنوم أهم من أي «تدريب». اجعل الجلسة قصيرة وممتعة وبمرافقة شخص كبير.",
      focus: ["pairs", "simon", "corsi", "gonogo", "react"],
      tips: [
        "جلسات قصيرة (٥–١٠ دقائق) على دفعات، مع تشجيع لا تنافس.",
        "نوم منتظم ٩–١٢ ساعة وتقليل الشاشات قبل النوم.",
        "اللعب الحركي والألعاب التي تتطلب تذكّر القواعد.",
        "التسميع باللعب: «ماذا رأيت في الطريق؟» بدل الاختبار الرسمي.",
        "الاختبارات هنا تقديرية وبسيطة، ولا تُستخدم لتشخيص أي صعوبة تعلّم."
      ]
    },
    {
      id: "teen", label: "المراهقون", range: "١٣–١٧ سنة", icon: "◑", title: "مراهقون (١٣–١٧ سنة)",
      lead: "الذاكرة العاملة والتحكم التنفيذي يقتربان من مستوى البالغين، لكن النوم وتعدد المهام يؤثران بقوة. ركّز على التكرار المتباعد والتقطيع والاسترجاع النشط.",
      focus: ["digit", "corsi", "nback", "stroop", "trail", "paired"],
      tips: [
        "نوم ٨–١٠ ساعات؛ السهر يخفض الانتباه والاسترجاع.",
        "قسّم المادة إلى مقاطع صغيرة وراجعها بتباعد متزايد.",
        "استرجع من الذاكرة قبل إعادة القراءة (بطاقات، أسئلة ذاتية).",
        "قلّل تعدد المهام؛ التنقل بين الشاشات يبطئ الترميز.",
        "الرياضة الهوائية المنتظمة تحسّن الانتباه والذاكرة العاملة."
      ]
    },
    {
      id: "adult", label: "البالغون", range: "١٨–٥٩ سنة", icon: "◕", title: "بالغون (١٨–٥٩ سنة)",
      lead: "الذاكرة العرضية تبلغ ذروتها في العشرينات والثلاثينات ثم يبدأ تراجع بطيء جدًا. النوم والتوتر والحركة تفسّر كثيرًا من تقلّب أدائك اليومي.",
      focus: ["nback", "stroop", "trail", "fluency", "paired", "corsi"],
      tips: [
        "نوم ٧–٩ ساعات؛ التوتر المزمن يضرّ الانتباه والتوطيد.",
        "الترميز المزدوج (كلمة + صورة) والربط بالمعنى يرفع الاسترجاع.",
        "التكرار المتباعد والاسترجاع النشط أفضل من إعادة القراءة.",
        "نشاط بدني منتظم، وتغذية متوازنة، وضبط للأمراض المزمنة.",
        "أعد القياس شهريًا بدل يوميًا؛ الاتجاه أهم من رقم واحد."
      ]
    },
    {
      id: "senior", label: "كبار السن", range: "٦٠ سنة فأكثر", icon: "◉", title: "كبار السن (٦٠ سنة فأكثر)",
      lead: "بعض التراجع في سرعة المعالجة والذاكرة العرضية طبيعي مع العمر، لكن التمارين المنتظمة والنشاط الاجتماعي والنوم يحافظون على الوظائف المعرفية. أي تراجع ملحوظ أو سريع يحتاج تقييمًا طبيًا.",
      focus: ["digit", "corsi", "words", "paired", "fluency", "trail", "react"],
      tips: [
        "المشي والتمارين الهوائية وتدريبات القوة والتوازن.",
        "النشاط الاجتماعي والهوايات الذهنية الجديدة (لغة، آلة، لعب).",
        "فحص السمع والبصر والمراجعة الدورية للأدوية.",
        "التكرار المتباعد والربط بالصور والقصص لتثبيت المعلومات.",
        "أي نسيان يزعج يومك أو يتطور بسرعة ← استشر طبيبًا أو أخصائي أعصاب؛ هذه الاختبارات ليست تشخيصًا."
      ]
    }
  ];

  function readBests() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (_) { return {}; }
  }
  function saveBest(id, score, display) {
    const b = readBests();
    if (!b[id] || score > b[id].score) {
      b[id] = { score: Math.round(score), display, at: Date.now() };
      try { localStorage.setItem(STORE_KEY, JSON.stringify(b)); } catch (_) {}
      return b[id];
    }
    return b[id];
  }

  const ALL_AGES = ["child", "teen", "adult", "senior"];
  const list = [
    {
      id: "digit", name: "مدى الأرقام", icon: "⌨", tag: "ذاكرة عاملة",
      desc: "استمع إلى سلسلة أرقام ثم أعدها بالترتيب أو بالعكس. يقيس سعة الذاكرة اللفظية قصيرة الأمد.",
      duration: "٣–٥ دقائق", unit: "مدى",
      ages: ALL_AGES, ageLabel: "٦ سنوات فأكثر (العكس من ٨+)",
      source: "Digit Span — WAIS / WISC (Wechsler)"
    },
    {
      id: "corsi", name: "مكعبات كورسي", icon: "▣", tag: "ذاكرة مكانية",
      desc: "شاهد المكعبات المضيئة ثم انقر عليها بالترتيب نفسه. يقيس الذاكرة المكانية-البصرية العاملة.",
      duration: "٢–٤ دقائق", unit: "مدى",
      ages: ALL_AGES, ageLabel: "٥ سنوات فأكثر",
      source: "Corsi Block-Tapping Task (Corsi, 1972)"
    },
    {
      id: "words", name: "استرجاع الكلمات", icon: "✎", tag: "ذاكرة عرضية",
      desc: "احفظ ١٢ كلمة خلال ٢٠ ثانية، ثم تعرّف عليها بين كلمات مشتتة. يقيس الترميز والاسترجاع.",
      duration: "٣ دقائق", unit: "كلمة",
      ages: ALL_AGES, ageLabel: "٩ سنوات فأكثر",
      source: "Word-List Recall — مستوحى من RAVLT (Rey, 1958)"
    },
    {
      id: "paired", name: "تذكّر أزواج الكلمات", icon: "⚭", tag: "ذاكرة ترابطية",
      desc: "احفظ أزواج كلمات مترابطة، ثم استرجع الكلمة القرينة لكل زوج. يقيس الربط الترابطي في الذاكرة.",
      duration: "٣ دقائق", unit: "زوج",
      ages: ALL_AGES, ageLabel: "٨ سنوات فأكثر",
      source: "Paired Associates — WMS (Wechsler)"
    },
    {
      id: "nback", name: "اختبار N-Back", icon: "↺", tag: "ذاكرة عاملة",
      desc: "اضغط «تطابق» كلما كان الحرف الحالي مطابقًا للحرف الذي ظهر قبل نوبتين. تدريب على التحديث الذهني.",
      duration: "٣ دقائق", unit: "دقة",
      ages: ["teen", "adult", "senior"], ageLabel: "١٢ سنة فأكثر",
      source: "N-Back Task (Kirchner, 1958; Jaeggi et al., 2008)"
    },
    {
      id: "simon", name: "تسلسل سايمون", icon: "◉", tag: "تتابع",
      desc: "راقب تسلسل الأضواء وكرره. يزداد التسلسل طولًا في كل جولة. يقيس الذاكرة التسلسلية والانتباه.",
      duration: "٢–٣ دقائق", unit: "مستوى",
      ages: ALL_AGES, ageLabel: "٥ سنوات فأكثر",
      source: "Simon Game — مدى تسلسلي بصري-حركي"
    },
    {
      id: "pairs", name: "مطابقة الأزواج", icon: "▦", tag: "ذاكرة بصرية",
      desc: "اقلب البطاقات واعثر على الأزواج المتطابقة بأقل عدد من المحاولات. يقيس الذاكرة البصرية والمكانية.",
      duration: "٢–٤ دقائق", unit: "نقلة",
      ages: ALL_AGES, ageLabel: "٥ سنوات فأكثر",
      source: "Visual Paired Associates — مهمة ذاكرة بصرية"
    },
    {
      id: "stroop", name: "ستروب الألوان", icon: "◐", tag: "تثبيط وانتباه",
      desc: "اختر لون الحبر الذي كُتبت به الكلمة لا معناها. يقيس كفّ الاستجابة والانتباه الانتقائي تحت التعارض.",
      duration: "٢–٣ دقائق", unit: "دقة",
      ages: ALL_AGES, ageLabel: "٨ سنوات فأكثر",
      source: "Stroop Color–Word Test (Stroop, 1935)"
    },
    {
      id: "trail", name: "تتبّع المسار A/B", icon: "⤳", tag: "سرعة ومرونة",
      desc: "صِل الأرقام بالترتيب ثم بالتبادل مع الحروف بأسرع ما يمكن. يقيس سرعة المعالجة والمرونة الذهنية.",
      duration: "٣–٥ دقائق", unit: "زمن",
      ages: ALL_AGES, ageLabel: "٨ سنوات فأكثر",
      source: "Trail Making Test A/B (Reitan, 1958)"
    },
    {
      id: "gonogo", name: "إشارة / كفّ", icon: "✋", tag: "كفّ الاستجابة",
      desc: "اضغط بسرعة عند ظهور حرفين محددين فقط، وامتنع عن الضغط مع بقية الحروف. يقيس الاندفاع والانتباه المستمر.",
      duration: "٢–٣ دقائق", unit: "دقة",
      ages: ALL_AGES, ageLabel: "٥ سنوات فأكثر",
      source: "Go/No-Go Task (Donders, 1868)"
    },
    {
      id: "react", name: "زمن رد الفعل", icon: "⚡", tag: "سرعة الاستجابة",
      desc: "اضغط بأسرع ما يمكن لحظة تحوّل الدائرة إلى الأخضر. يقيس سرعة المعالجة الحركية البسيطة.",
      duration: "دقيقتان", unit: "ملّي ثانية",
      ages: ALL_AGES, ageLabel: "٥ سنوات فأكثر",
      source: "Simple Reaction Time (Donders, 1868)"
    },
    {
      id: "fluency", name: "الطلاقة اللفظية", icon: "⌁", tag: "طلاقة دلالية",
      desc: "اكتب أكبر عدد من أسماء الحيوانات خلال ٦٠ ثانية دون تكرار. يقيس سرعة الاسترجاع من الذاكرة الدلالية.",
      duration: "دقيقتان", unit: "كلمة",
      ages: ALL_AGES, ageLabel: "٨ سنوات فأكثر (كتابة)",
      source: "Semantic Verbal Fluency (Borkowski et al., 1967)"
    },
    {
      id: "iq", name: "نماذج ذكاء", icon: "◈", tag: "استدلال",
      desc: "٩ أسئلة في المصفوفات والسلاسل الرقمية والتناظر اللفظي والمنطق. نماذج تدريبية لا تُغني عن اختبار معياري.",
      duration: "٨–١٢ دقيقة", unit: "إجابة",
      ages: ALL_AGES, ageLabel: "١٠ سنوات فأكثر",
      source: "على غرار مصفوفات رافن (Raven, 1938) — تدريبي"
    },
    {
      id: "quiz", name: "اختبار المفاهيم", icon: "§", tag: "معرفة",
      desc: "أسئلة على المفاهيم والنظريات ومناطق المخ والأمراض والعلاج. يقيس فهمك للمحتوى لا ذاكرتك فقط.",
      duration: "١٠–١٥ دقيقة", unit: "إجابة",
      ages: ["teen", "adult", "senior"], ageLabel: "١٣ سنة فأكثر",
      source: "اختبار معرفي تعليمي من محتوى التطبيق"
    }
  ];

  const listById = {};
  list.forEach(t => { listById[t.id] = t; });

  /* --------------------------------------------------------------------------
     أدوات الواجهة
     -------------------------------------------------------------------------- */
  function ring(percent, label) {
    const p = clamp(percent, 0, 100);
    const c = 2 * Math.PI * 54;
    return `<div class="result-ring">
      <svg viewBox="0 0 132 132">
        <circle class="bg" cx="66" cy="66" r="54"></circle>
        <circle class="fg" cx="66" cy="66" r="54" stroke-dasharray="${c}" stroke-dashoffset="${c}"></circle>
      </svg>
      <span class="val">${label}</span>
    </div>`;
  }

  function animateRing(root, percent) {
    const c = 2 * Math.PI * 54;
    const el = root.querySelector(".result-ring .fg");
    if (!el) return;
    const target = c - (clamp(percent, 0, 100) / 100) * c;
    requestAnimationFrame(() => {
      el.style.strokeDashoffset = String(target);
    });
  }

  function intro(meta, bodyHtml, actionsHtml) {
    const sci = (meta.source || meta.ageLabel) ? `<div class="test-science">
        ${meta.source ? `<span><b>الأصل العالمي:</b> ${meta.source}</span>` : ""}
        ${meta.ageLabel ? `<span><b>الفئة العمرية:</b> ${meta.ageLabel}</span>` : ""}
        <span><b>يقيس:</b> ${meta.tag}</span>
      </div>` : "";
    return `<div class="test-intro">
      <div class="big-ico">${meta.icon}</div>
      <h4>${meta.name}</h4>
      <p>${meta.desc}</p>
      ${sci}
      <p class="tiny muted" style="margin:0 0 6px">نسخة تعليمية مبسّطة مستوحاة من المهمة الأصلية، وليست النسخة المعيارية الرسمية ولا تُستخدم للتشخيص.</p>
      ${bodyHtml || ""}
      <div class="test-actions">${actionsHtml || ""}</div>
    </div>`;
  }

  function resultScreen(meta, percent, display, note, details) {
    return `<div class="test-center">
      ${ring(percent, percent + "٪")}
      <h4 style="margin:0">${meta.name} — ${display}</h4>
      <p class="result-note">${note}</p>
      ${details ? `<div class="result-note" style="margin-top:6px">${details}</div>` : ""}
      <div class="test-actions">
        <button class="btn btn-primary" data-test-restart>إعادة المحاولة</button>
        <button class="btn" data-test-exit>كل الاختبارات</button>
      </div>
      <p class="tiny muted" style="margin:0">النتائج محفوظة محليًا على جهازك فقط، وليست تشخيصًا طبيًا.</p>
    </div>`;
  }

  function normText(id) {
    return {
      digit: "المتوسط التقريبي لدى البالغين ٧±٢ للأمام و٥±٢ للعكس. الإرهاق والقلق يخفضان النتيجة مؤقتًا.",
      pairs: "مع ٨ أزواج، ١٦ نقلة هو الحد الأدنى النظري؛ ٢٠–٣٠ نقلة نتيجة معتادة. الأداء يتحسن بالتدريب.",
      simon: "معظم البالغين يصلون إلى ٦–٩ عناصر. الأداء يتأثر بالانتباه والنوم.",
      words: "متوسط الاسترجاع الفوري لدى البالغين ٥–٧ من ١٢ كلمة، ويقل مع العمر قليلًا.",
      nback: "دقة ٨٠٪ أو أكثر في 2-back جيدة. هذا تدريب لا اختبار ذكاء معياري.",
      iq: "هذه نماذج تدريبية على أنماط الاستدلال، ولا تُقاس بها نسبة ذكاء ولا تُشخَّص بها أي حالة.",
      quiz: "الهدف تعليمي: راجع الأسئلة التي أخطأت فيها عبر قسم المفاهيم والنظريات.",
      corsi: "المتوسط لدى البالغين ٥–٦ مكعبات (حتى ٧)، ويقترب من ٨–٩ لدى الأصغر سنًا. التراجع الكبير عن المعتاد يستحق الانتباه.",
      stroop: "اختبار ستروب (١٩٣٥) من أشهر مقاييس التثبيط والانتباه الانتقائي؛ زمن الاستجابة عادة ٠٫٦–١٫٢ ثانية للمحاولة لدى البالغين، والدقة ٩٠٪ فأكثر مؤشر جيد.",
      trail: "اختبار تتبّع المسار (Reitan, 1958) شائع عالميًا لقياس سرعة المعالجة والمرونة؛ غالبًا أقل من ٤٠ ثانية للجزء أ وأقل من ٨٠ ثانية للجزء ب لدى البالغين.",
      gonogo: "تُعدّ الدقة فوق ٨٥٪ مع أخطاء اندفاع قليلة أداءً جيدًا؛ يقيس هذا الاختبار كفّ الاستجابة والانتباه المستمر لا الذكاء.",
      react: "متوسط زمن رد الفعل البسيط لدى البالغين ٢٠٠–٣٠٠ ملّي ثانية، وهو أسرع في الشباب وأبطأ قليلًا مع العمر وبعد الإرهاق.",
      fluency: "في الطلاقة الدلالية (حيوانات خلال ٦٠ ثانية) يُتوقع من البالغين الأصحاء ١٥–٢٥ اسمًا؛ الأداء يتأثر بالتعليم واللغة والثقافة.",
      paired: "متوسط البالغين ٥–٦ أزواج من ٨ بعد عرض واحد؛ ربط الكلمتين في صورة ذهنية واحدة يحسّن الاسترجاع."
    }[id] || "";
  }

  /* --------------------------------------------------------------------------
     مدير التشغيل
     -------------------------------------------------------------------------- */
  function run(id, mount, opts) {
    opts = opts || {};
    const meta = listById[id];
    if (!meta) return { destroy() {} };

    let timers = [];
    let alive = true;
    let finished = false;
    let interval = null;

    function later(fn, ms) {
      const t = setTimeout(() => { if (alive) fn(); }, ms);
      timers.push(t);
      return t;
    }
    function clearAll() {
      timers.forEach(clearTimeout);
      timers = [];
      if (interval) { clearInterval(interval); interval = null; }
    }

    function finish(percent, display, note, details) {
      if (!alive || finished) return;
      finished = true;
      clearAll();
      const p = Math.round(clamp(percent, 0, 100));
      saveBest(id, p, display);
      mount.innerHTML = resultScreen(meta, p, display, note || normText(id), details);
      animateRing(mount, p);
      const r = mount.querySelector("[data-test-restart]");
      const x = mount.querySelector("[data-test-exit]");
      if (r) r.addEventListener("click", () => { if (opts.onRestart) opts.onRestart(); });
      if (x) x.addEventListener("click", () => { if (opts.onExit) opts.onExit(); });
      if (opts.onDone) opts.onDone({ id, score: p, display });
    }

    function shell(inner) {
      mount.innerHTML = inner;
    }

    function startIntro(inner, startFn) {
      shell(inner);
      const btn = mount.querySelector("[data-start]");
      if (btn) btn.addEventListener("click", startFn);
    }

    const api = {
      destroy() {
        alive = false;
        clearAll();
        mount.innerHTML = "";
      }
    };

    /* ======================================================================
       ١) مدى الأرقام
       ====================================================================== */
    if (id === "digit") {
      const introHtml = intro(meta,
        `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">
          ستظهر الأرقام واحدًا تلو الآخر على الشاشة. أدخلها كما ظهرت بالترتيب، أو معكوسة من آخر رقم إلى أوّله. لا حاجة للمسافات.
        </div>`,
        `<button class="btn btn-primary" data-start="forward">ابدأ · بالترتيب</button>
         <button class="btn" data-start="backward">ابدأ · بالعكس</button>`);

      const normDigits = (s) => String(s || "")
        .replace(/[٠-٩۰-۹]/g, c => String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(c)))
        .replace(/\D/g, "");

      function begin(mode) {
        let level = mode === "forward" ? 3 : 2;
        let attempt = 0;
        let maxSpan = 0;
        let seq = [];
        let accepting = false;

        function nextTrial() {
          if (!alive) return;
          seq = [];
          let prev = -1;
          for (let i = 0; i < level; i++) {
            let d;
            do { d = Math.floor(Math.random() * 10); } while (d === prev);
            seq.push(d); prev = d;
          }
          accepting = false;
          shell(`<div class="test-center">
            <div class="test-sub">الطول ${arNum(level)} · المحاولة ${arNum(attempt + 1)}</div>
            <div class="test-display" id="digitDisplay" aria-live="polite">استعد…</div>
            <div class="test-sub" id="digitHint">${mode === "forward" ? "تذكّر الترتيب كما ظهر" : "اعكس الترتيب من الآخر"} · أفضل مدى: ${arNum(maxSpan)}</div>
          </div>`);
          const disp = mount.querySelector("#digitDisplay");
          later(() => {
            if (!alive) return;
            let i = 0;
            (function step() {
              if (!alive) return;
              if (i < seq.length) {
                disp.textContent = String(seq[i]);
                i++;
                later(() => {
                  if (!alive) return;
                  disp.textContent = "";
                  later(step, 170);
                }, 760);
              } else {
                askInput();
              }
            })();
          }, 750);
        }

        function askInput() {
          accepting = true;
          shell(`<div class="test-center">
            <div class="test-sub">الطول ${arNum(level)} · ${mode === "forward" ? "بالترتيب" : "بالعكس"}</div>
            <div class="test-display" style="font-size:1.7rem">${mode === "forward" ? "اكتبها كما ظهرت" : "اكتبها بالعكس"}</div>
            <input class="test-input" id="digitInput" inputmode="numeric" autocomplete="off" aria-label="أدخل الأرقام" placeholder="مثال: ٤٧٢">
            <div class="test-actions"><button class="btn btn-primary" id="digitSubmit">تحقّق</button></div>
          </div>`);
          const input = mount.querySelector("#digitInput");
          const submit = mount.querySelector("#digitSubmit");
          later(() => { try { input.focus(); } catch (_) {} }, 50);

          function check() {
            if (!accepting || !alive) return;
            accepting = false;
            const expected = (mode === "forward" ? seq : seq.slice().reverse()).join("");
            const got = normDigits(input.value);
            if (got === expected) {
              maxSpan = Math.max(maxSpan, level);
              attempt = 0;
              level++;
              shell(`<div class="test-center"><div class="test-display" style="color:var(--ok)">✓</div><p>إجابة صحيحة! ننتقل إلى طول أطول.</p></div>`);
              later(() => {
                if (!alive) return;
                if (level > 9) {
                  finish(maxSpan / 9 * 100, "مدى " + arNum(maxSpan) + " أرقام",
                    `أتممت الطول ${arNum(maxSpan)} ${mode === "forward" ? "بالترتيب" : "بالعكس"}. ${normText("digit")}`,
                    "يتوقف الاختبار بعد خطأين في الطول نفسه.");
                } else nextTrial();
              }, 950);
            } else {
              attempt++;
              if (attempt >= 2) {
                finish(maxSpan / 9 * 100, "مدى " + arNum(maxSpan) + " أرقام",
                  `أطول مدى أتقنته: ${arNum(maxSpan)}. الإجابة الصحيحة كانت ${expected}. ${normText("digit")}`,
                  "يتوقف الاختبار بعد خطأين في الطول نفسه.");
              } else {
                shell(`<div class="test-center"><div class="test-display" style="color:var(--rose)">✗</div><p>إجابة غير صحيحة. ستحصل على محاولة أخرى بالطول نفسه.</p></div>`);
                later(nextTrial, 1100);
              }
            }
          }
          submit.addEventListener("click", check);
          input.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
        }

        shell(`<div class="test-center">
          <div class="test-sub">الوضع: ${mode === "forward" ? "بالترتيب" : "بالعكس"}</div>
          <div class="test-display" style="font-size:1.7rem">استعد…</div>
          <div class="test-sub">سيبدأ الطول ${arNum(level)} أرقام</div>
        </div>`);
        later(nextTrial, 900);
      }

      shell(introHtml);
      mount.querySelectorAll("[data-start]").forEach(b => {
        b.addEventListener("click", () => {
          mount.innerHTML = "";
          begin(b.getAttribute("data-start"));
        });
      });
      return api;
    }

    /* ======================================================================
       ٢) مطابقة الأزواج
       ====================================================================== */
    if (id === "pairs") {
      const symbols = ["◈", "☾", "✦", "❖", "◉", "♁", "✶", "⌘"];
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">اقلب بطاقتين في كل مرة. الهدف: أقل عدد من النقلات. لا تعتمد على السرعة وحدها.</div>`,
        `<button class="btn btn-primary" data-start>ابدأ اللعب</button>`), () => {
        const deck = shuffle(symbols.concat(symbols).map((s, i) => ({ s, key: i })));
        let flipped = [];
        let matched = 0;
        let moves = 0;
        let lock = false;
        const started = Date.now();

        shell(`<div class="test-center">
          <div class="test-sub" style="display:flex;gap:18px;justify-content:center;width:100%;flex-wrap:wrap">
            <span>النقلات: <b id="pairMoves">٠</b></span>
            <span>الأزواج: <b id="pairFound">٠ / ٨</b></span>
            <span>الزمن: <b id="pairTime">٠ث</b></span>
          </div>
          <div class="mem-grid" id="memGrid" role="grid" aria-label="شبكة بطاقات"></div>
        </div>`);
        const grid = mount.querySelector("#memGrid");
        const movesEl = mount.querySelector("#pairMoves");
        const foundEl = mount.querySelector("#pairFound");
        const timeEl = mount.querySelector("#pairTime");

        deck.forEach((card, idx) => {
          const b = document.createElement("button");
          b.className = "mem-tile";
          b.type = "button";
          b.setAttribute("aria-label", "بطاقة " + (idx + 1));
          b.dataset.sym = card.s;
          b.textContent = card.s;
          b.addEventListener("click", () => {
            if (lock || b.classList.contains("flipped") || b.classList.contains("matched")) return;
            b.classList.add("flipped");
            flipped.push(b);
            if (flipped.length === 2) {
              moves++;
              movesEl.textContent = arNum(moves);
              const [a, c] = flipped;
              if (a.dataset.sym === c.dataset.sym) {
                a.classList.add("matched"); c.classList.add("matched");
                matched += 1;
                foundEl.textContent = arNum(matched) + " / ٨";
                flipped = [];
                if (matched === 8) {
                  const secs = Math.max(1, Math.round((Date.now() - started) / 1000));
                  const eff = clamp(Math.round(16 / Math.max(16, moves) * 100), 5, 100);
                  finish(eff, arNum(moves) + " نقلة",
                    `أكملت الأزواج الثمانية في ${arNum(moves)} نقلة خلال ${arNum(secs)} ثانية. الحد النظري ١٦ نقلة. ${normText("pairs")}`,
                    "كل نقلة زائدة تعني معلومة بصرية لم تُرمَّز جيدًا أو انتباهًا مشتتًا.");
                }
              } else {
                lock = true;
                a.classList.add("wrong"); c.classList.add("wrong");
                later(() => {
                  a.classList.remove("flipped", "wrong");
                  c.classList.remove("flipped", "wrong");
                  flipped = [];
                  lock = false;
                }, 720);
              }
            }
          });
          grid.appendChild(b);
        });

        interval = setInterval(() => {
          if (!alive) return;
          const secs = Math.round((Date.now() - started) / 1000);
          timeEl.textContent = arNum(secs) + "ث";
        }, 500);
      });
      return api;
    }

    /* ======================================================================
       ٣) تسلسل سايمون
       ====================================================================== */
    if (id === "simon") {
      const pads = [
        { color: "#5fd6c6", label: "١", name: "أخضر" },
        { color: "#d9b370", label: "٢", name: "ذهبي" },
        { color: "#e69090", label: "٣", name: "وردي" },
        { color: "#a99bff", label: "٤", name: "بنفسجي" }
      ];
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">شاهد التسلسل ثم كرره بالنقر على الأضواء بالترتيب نفسه. يزيد التسلسل عنصرًا في كل جولة.</div>`,
        `<button class="btn btn-primary" data-start>ابدأ</button>`), () => {
        let seq = [];
        let idx = 0;
        let accepting = false;
        let best = 0;

        shell(`<div class="test-center">
          <div class="test-sub" id="simonInfo">المستوى ١ · راقب…</div>
          <div class="simon-grid" id="simonGrid"></div>
        </div>`);
        const grid = mount.querySelector("#simonGrid");
        const info = mount.querySelector("#simonInfo");
        const buttons = pads.map((p, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "simon-pad";
          b.style.background = "color-mix(in srgb, " + p.color + " 55%, var(--panel))";
          b.style.color = p.color;
          b.innerHTML = `<span>${p.label}</span>`;
          b.setAttribute("aria-label", p.name);
          b.addEventListener("click", () => press(i));
          grid.appendChild(b);
          return b;
        });

        function light(i, ms) {
          const b = buttons[i];
          b.classList.add("lit");
          later(() => b.classList.remove("lit"), ms);
        }

        function showSequence() {
          accepting = false;
          idx = 0;
          info.textContent = "المستوى " + arNum(seq.length) + " · راقب…";
          buttons.forEach(b => b.disabled = true);
          let i = 0;
          function step() {
            if (!alive) return;
            if (i >= seq.length) {
              later(() => {
                accepting = true;
                buttons.forEach(b => b.disabled = false);
                info.textContent = "المستوى " + arNum(seq.length) + " · كرر التسلسل";
              }, 260);
              return;
            }
            light(seq[i], 520);
            i++;
            later(step, 780);
          }
          later(step, 550);
        }

        function nextRound() {
          const last = seq.length ? seq[seq.length - 1] : -1;
          let pick;
          do { pick = Math.floor(Math.random() * 4); } while (pick === last && Math.random() < 0.8);
          seq.push(pick);
          showSequence();
        }

        function press(i) {
          if (!accepting || !alive) return;
          light(i, 180);
          if (seq[idx] !== i) {
            accepting = false;
            buttons.forEach(b => b.disabled = true);
            finish(clamp((best / 12) * 100, 0, 100), "مستوى " + arNum(best),
              `توقفت عند تسلسل من ${arNum(seq.length)} عنصرًا، وأكملت ${arNum(best)} بنجاح. ${normText("simon")}`);
            return;
          }
          idx++;
          if (idx === seq.length) {
            accepting = false;
            best = seq.length;
            info.textContent = "أحسنت! المستوى التالي…";
            later(nextRound, 850);
          }
        }

        nextRound();
      });
      return api;
    }

    /* ======================================================================
       ٤) استرجاع الكلمات
       ====================================================================== */
    if (id === "words") {
      const pool = ["مفتاح", "نافذة", "نهر", "كتاب", "شمس", "حصان", "جبل", "ساعة", "وردة", "قمر", "طاولة", "باب", "سحابة", "قلم", "بحر", "طائر", "مصباح", "كرسي", "حديقة", "حجر", "قمح", "عسل", "ريشة", "جسر"];
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">ستظهر ١٢ كلمة لمدة ٢٠ ثانية. اقرأها بتركيز واربطها بصور ذهنية. ثم اختر الكلمات التي رأيتها فقط.</div>`,
        `<button class="btn btn-primary" data-start>ابدأ الحفظ</button>`), () => {
        const chosen = shuffle(pool);
        const targets = chosen.slice(0, 12);
        const foils = chosen.slice(12, 24);
        let timeLeft = 20;
        let phase = "study";

        shell(`<div class="test-center">
          <div class="test-sub" id="wordInfo">احفظ الكلمات · بقي ٢٠ ثانية</div>
          <div class="grid" id="wordGrid" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;width:min(560px,100%)"></div>
          <div class="test-actions"><button class="btn" id="wordEarly">انتهيت، ابدأ الاسترجاع</button></div>
        </div>`);
        const grid = mount.querySelector("#wordGrid");
        const info = mount.querySelector("#wordInfo");

        targets.forEach(w => {
          const d = document.createElement("div");
          d.className = "mem-tile flipped";
          d.style.aspectRatio = "auto";
          d.style.padding = "10px 4px";
          d.style.fontSize = "1rem";
          d.textContent = w;
          grid.appendChild(d);
        });

        function toRecall() {
          if (phase !== "study" || !alive) return;
          phase = "recall";
          clearAll();
          const all = shuffle(targets.concat(foils));
          const selected = new Set();
          shell(`<div class="test-center">
            <div class="test-sub">اختر الكلمات التي ظهرت لك فقط (بدون تخمين)</div>
            <div class="grid" id="recallGrid" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;width:min(600px,100%)"></div>
            <div class="test-actions">
              <button class="btn btn-primary" id="recallSubmit">تأكيد الإجابات</button>
            </div>
            <div class="test-sub" id="recallCount">٠ مختارة</div>
          </div>`);
          const rg = mount.querySelector("#recallGrid");
          const countEl = mount.querySelector("#recallCount");
          all.forEach(w => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "quiz-opt";
            b.style.textAlign = "center";
            b.textContent = w;
            b.addEventListener("click", () => {
              if (selected.has(w)) { selected.delete(w); b.classList.remove("correct"); b.style.borderColor = ""; b.style.background = ""; }
              else { selected.add(w); b.style.borderColor = "var(--gold)"; b.style.background = "var(--gold-dim)"; }
              countEl.textContent = arNum(selected.size) + " مختارة";
            });
            rg.appendChild(b);
          });
          mount.querySelector("#recallSubmit").addEventListener("click", () => {
            let correct = 0, falsePos = 0, missed = [];
            targets.forEach(w => { if (selected.has(w)) correct++; else missed.push(w); });
            foils.forEach(w => { if (selected.has(w)) falsePos++; });
            const score = clamp(correct - falsePos, 0, 12);
            finish(score / 12 * 100, arNum(score) + " / ١٢",
              `تذكرت ${arNum(correct)} كلمة، وأضفت ${arNum(falsePos)} كلمة خاطئة. ${normText("words")}`,
              missed.length ? "كلمات لم تسترجعها: " + missed.join("، ") + "." : "استرجعت كل الكلمات!");
          });
        }

        mount.querySelector("#wordEarly").addEventListener("click", toRecall);
        interval = setInterval(() => {
          if (!alive || phase !== "study") return;
          timeLeft--;
          info.textContent = "احفظ الكلمات · بقي " + arNum(Math.max(0, timeLeft)) + " ثانية";
          if (timeLeft <= 0) toRecall();
        }, 1000);
      });
      return api;
    }

    /* ======================================================================
       ٥) N-Back
       ====================================================================== */
    if (id === "nback") {
      const letters = ["ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "ه", "و", "ي"];
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">
          <b>2-Back:</b> اضغط «تطابق» إذا كان الحرف الحالي هو نفسه الحرف الذي ظهر قبل نوبتين. لا تضغط إذا اختلف. لديك ١٫٨ ثانية لكل حرف.
        </div>`,
        `<button class="btn btn-primary" data-start>ابدأ الاختبار</button>`), () => {
        const total = 24;
        const seq = [];
        for (let i = 0; i < total; i++) {
          if (i >= 2 && Math.random() < 0.33) seq.push(seq[i - 2]);
          else {
            let c;
            do { c = letters[Math.floor(Math.random() * letters.length)]; } while (i >= 2 && c === seq[i - 2]);
            seq.push(c);
          }
        }
        let trial = 0, correct = 0, answered = false, pressed = false;

        shell(`<div class="test-center">
          <div class="test-sub" id="nbInfo">الحرف ١ من ٢٤ · 2-Back</div>
          <div class="test-display" id="nbLetter" aria-live="polite">…</div>
          <div class="test-actions"><button class="btn btn-primary" id="nbMatch" disabled>تطابق (Space)</button></div>
          <div class="test-sub">اضغط فقط عند التطابق مع ما قبل نوبتين</div>
        </div>`);
        const letterEl = mount.querySelector("#nbLetter");
        const infoEl = mount.querySelector("#nbInfo");
        const matchBtn = mount.querySelector("#nbMatch");

        function showTrial() {
          if (!alive) return;
          if (trial >= total) { endTest(); return; }
          answered = false; pressed = false;
          letterEl.textContent = seq[trial];
          infoEl.textContent = "الحرف " + arNum(trial + 1) + " من " + arNum(total) + " · 2-Back";
          matchBtn.disabled = false;
          matchBtn.style.opacity = "1";
          const thisTrial = trial;
          later(() => {
            if (!alive || thisTrial !== trial) return;
            if (!answered) { answered = true; pressed = false; }
            const isMatch = thisTrial >= 2 && seq[thisTrial] === seq[thisTrial - 2];
            if (isMatch === pressed) correct++;
            matchBtn.disabled = true;
            matchBtn.style.opacity = ".4";
            trial++;
            later(showTrial, 260);
          }, 1800);
        }

        function press() {
          if (!alive || answered || matchBtn.disabled) return;
          answered = true;
          pressed = true;
          matchBtn.disabled = true;
          matchBtn.style.opacity = ".4";
          // ننتظر نهاية النافذة الزمنية للحكم
        }

        function endTest() {
          const pct = Math.round(correct / total * 100);
          let note = normText("nback");
          if (pct >= 85) note = "دقة ممتازة في 2-Back. " + note;
          else if (pct >= 65) note = "دقة جيدة، ويمكن تحسينها بالتدريب المنتظم. " + note;
          else note = "قد يكون الاختبار صعبًا في البداية؛ جرّب 1-Back ثم عُد. " + note;
          finish(pct, pct + "٪ دقة", note, `أجبت بشكل صحيح في ${arNum(correct)} من ${arNum(total)} نوبة.`);
        }

        matchBtn.addEventListener("click", press);
        function key(e) {
          if (e.code === "Space") { e.preventDefault(); press(); }
        }
        document.addEventListener("keydown", key);
        const oldDestroy = api.destroy;
        api.destroy = function () { document.removeEventListener("keydown", key); oldDestroy(); };

        later(showTrial, 700);
      });
      return api;
    }

    /* ======================================================================
       ٦) نماذج الذكاء
       ====================================================================== */
    if (id === "iq") {
      const cellHtml = (c) => {
        if (!c) return "";
        const glyphs = Array.from({ length: c.n || 1 }, () => `<span>${c.g}</span>`).join("");
        return `<div class="cell" style="color:${c.color || "var(--gold-2)"};font-size:1.2rem;display:flex;align-items:center;justify-content:center;gap:2px;flex-wrap:wrap;${c.rot ? "transform:rotate(" + c.rot + "deg)" : ""}">${glyphs}</div>`;
      };
      const questions = [
        {
          q: "أكمل النمط: في كل صف شكل واحد، وتزداد العدد تدريجيًا عبر الأعمدة.",
          matrix: [
            { g: "●", n: 1 }, { g: "●", n: 2 }, { g: "●", n: 3 },
            { g: "■", n: 1 }, { g: "■", n: 2 }, { g: "■", n: 3 },
            { g: "▲", n: 1 }, { g: "▲", n: 2 }, null
          ],
          opts: ["▲ ▲ ▲", "▲ ▲", "■ ■ ■", "● ● ●"],
          cells: [
            [{ g: "▲", n: 3 }], [{ g: "▲", n: 2 }], [{ g: "■", n: 3 }], [{ g: "●", n: 3 }]
          ],
          a: 0,
          why: "كل صف يحافظ على الشكل نفسه (دائرة، مربع، مثلث)، وعدد العناصر يتزايد ١ ثم ٢ ثم ٣ عبر الأعمدة. المفقود: ٣ مثلثات."
        },
        {
          q: "أكمل نمط الدوران: كل خلية تدور ٩٠ درجة عن التي قبلها في الصف.",
          matrix: [
            { g: "➤", n: 1, rot: 0 }, { g: "➤", n: 1, rot: 90 }, { g: "➤", n: 1, rot: 180 },
            { g: "➤", n: 1, rot: 90 }, { g: "➤", n: 1, rot: 180 }, { g: "➤", n: 1, rot: 270 },
            { g: "➤", n: 1, rot: 180 }, { g: "➤", n: 1, rot: 270 }, null
          ],
          opts: ["➤ (٠°)", "➤ (٩٠°)", "➤ (١٨٠°)", "➤ (٢٧٠°)"],
          cells: [
            [{ g: "➤", n: 1, rot: 0 }], [{ g: "➤", n: 1, rot: 90 }],
            [{ g: "➤", n: 1, rot: 180 }], [{ g: "➤", n: 1, rot: 270 }]
          ],
          a: 0,
          why: "الدوران يزيد ٩٠° في كل خطوة؛ بعد ٢٧٠° يأتي ٣٦٠° أي ٠°. الاتجاه يعود إلى الأصل."
        },
        {
          q: "أكمل النمط العددي: العدد يزداد بمقدار ١ في كل خطوة أفقية ورأسية.",
          matrix: [
            { g: "●", n: 1 }, { g: "●", n: 2 }, { g: "●", n: 3 },
            { g: "●", n: 2 }, { g: "●", n: 3 }, { g: "●", n: 4 },
            { g: "●", n: 3 }, { g: "●", n: 4 }, null
          ],
          opts: ["● ● ● ●", "● ● ● ● ●", "● ● ● ● ● ●", "● ● ●"],
          cells: [
            [{ g: "●", n: 4 }], [{ g: "●", n: 5 }], [{ g: "●", n: 6 }], [{ g: "●", n: 3 }]
          ],
          a: 1,
          why: "العدد = رقم الصف + رقم العمود - ١؛ الخلية الأخيرة (٣+٣-١) = ٥."
        },
        {
          q: "ما العدد التالي؟ ٢ ، ٦ ، ١٢ ، ٢٠ ، ٣٠ ، …",
          opts: ["٣٦", "٤٠", "٤٢", "٤٥"],
          a: 2,
          why: "الفروق: ٤، ٦، ٨، ١٠، ثم ١٢. إذن ٣٠ + ١٢ = ٤٢."
        },
        {
          q: "ما العدد التالي؟ ٣ ، ٦ ، ١٢ ، ٢٤ ، …",
          opts: ["٣٦", "٤٢", "٤٨", "٦٠"],
          a: 2,
          why: "كل حد يُضاعف: ٣×٢=٦، ٦×٢=١٢، ١٢×٢=٢٤، ٢٤×٢=٤٨."
        },
        {
          q: "الطبيب : المستشفى :: المعلّم : ؟",
          opts: ["الكتاب", "المدرسة", "الطالب", "الامتحان"],
          a: 1,
          why: "العلاقة مكان العمل: الطبيب يعمل في المستشفى، والمعلّم يعمل في المدرسة."
        },
        {
          q: "النسيان : الذاكرة :: الصدأ : ؟",
          opts: ["الحديد", "الماء", "النار", "البناء"],
          a: 0,
          why: "النسيان يؤثر على الذاكرة كما يؤثر الصدأ على الحديد: علاقة تلف/تآكل."
        },
        {
          q: "كل الكتب مفيدة. بعض المفيدة صعبة. أي استنتاج يلزم منطقيًا؟",
          opts: ["كل الكتب صعبة", "بعض الكتب قد تكون صعبة", "لا كتاب صعب", "كل الصعب كتب"],
          a: 1,
          why: "من «بعض المفيد صعب» و«كل الكتب مفيدة» يلزم أن بعض الكتب قد تكون صعبة، دون تعميم."
        },
        {
          q: "إذا كان اليوم قبل الثلاثاء بيومين، فما هو اليوم؟",
          opts: ["الأحد", "الاثنين", "السبت", "الجمعة"],
          a: 0,
          why: "قبل الثلاثاء بيومين هو الأحد (الاثنين قبله بيوم، والأحد قبله بيومين)."
        }
      ];

      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">لا يوجد وقت صارم. اقرأ السؤال جيدًا؛ ستظهر الإجابة الصحيحة والتفسير بعد كل اختيار. النتيجة تدريبية.</div>`,
        `<button class="btn btn-primary" data-start>ابدأ الأسئلة</button>`), () => {
        let qIndex = 0, score = 0;

        function renderQuestion() {
          if (!alive) return;
          if (qIndex >= questions.length) {
            const pct = Math.round(score / questions.length * 100);
            let note = normText("iq");
            if (pct >= 85) note = "أداء مرتفع في هذه النماذج. " + note;
            else if (pct >= 60) note = "أداء جيد مع مجال للتحسن في بعض أنماط الاستدلال. " + note;
            else note = "هذه النماذج تدريبية؛ حلّلها بهدوء وراجع التفسيرات. " + note;
            finish(pct, arNum(score) + " / " + arNum(questions.length), note);
            return;
          }
          const q = questions[qIndex];
          const matrixHtml = q.matrix ? `<div class="quiz-matrix">${q.matrix.map(cellHtml).join("")}</div>` : "";
          const optsHtml = q.opts.map((o, i) => {
            const preview = q.cells && q.cells[i] ? `<span style="display:inline-flex;gap:2px;margin-inline-end:6px">${q.cells[i].map(cellHtml).join("")}</span>` : "";
            return `<button class="quiz-opt" data-opt="${i}">${preview}<span>${o}</span></button>`;
          }).join("");

          shell(`<div class="test-center">
            <div class="test-sub">السؤال ${arNum(qIndex + 1)} من ${arNum(questions.length)}</div>
            <div class="quiz-q">${q.q}</div>
            ${matrixHtml}
            <div class="quiz-opts">${optsHtml}</div>
            <div class="test-actions" id="iqNextWrap" style="visibility:hidden">
              <button class="btn btn-primary" id="iqNext">التالي</button>
            </div>
            <p class="result-note" id="iqWhy" style="min-height:1.5em"></p>
          </div>`);

          const optBtns = Array.from(mount.querySelectorAll("[data-opt]"));
          optBtns.forEach(btn => {
            btn.addEventListener("click", () => {
              optBtns.forEach(b => b.disabled = true);
              const chosen = +btn.dataset.opt;
              if (chosen === q.a) { btn.classList.add("correct"); score++; }
              else {
                btn.classList.add("wrong");
                optBtns[q.a].classList.add("correct");
              }
              mount.querySelector("#iqWhy").textContent = q.why;
              const wrap = mount.querySelector("#iqNextWrap");
              wrap.style.visibility = "visible";
              const next = mount.querySelector("#iqNext");
              next.focus();
              next.addEventListener("click", () => { qIndex++; renderQuestion(); });
            });
          });
        }
        renderQuestion();
      });
      return api;
    }

    /* ======================================================================
       ٧) اختبار المفاهيم
       ====================================================================== */
    if (id === "quiz") {
      const bank = (ZN.data.quiz || []).slice();
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">${arNum(bank.length)} سؤالًا اختياريًا مع تفسير فوري. راجع الأخطاء بعد النتيجة عبر أقسام المفاهيم والنظريات والأمراض.</div>`,
        `<button class="btn btn-primary" data-start>ابدأ الاختبار</button>`), () => {
        let i = 0, score = 0;
        const wrong = [];

        function render() {
          if (!alive) return;
          if (i >= bank.length) {
            const pct = Math.round(score / bank.length * 100);
            let note = normText("quiz");
            if (pct >= 85) note = "فهم متقدم للمحتوى. " + note;
            else if (pct >= 60) note = "أساس جيد؛ راجع النقاط التي أخطأت فيها. " + note;
            else note = "ابدأ بقراءة المفاهيم والنظريات ثم أعد الاختبار. " + note;
            const details = wrong.length ? "راجع: " + wrong.map(w => w.cat + " — " + w.q).join(" · ") : "لا أخطاء — ممتاز!";
            finish(pct, arNum(score) + " / " + arNum(bank.length), note, details);
            return;
          }
          const q = bank[i];
          shell(`<div class="test-center">
            <div class="test-sub">السؤال ${arNum(i + 1)} من ${arNum(bank.length)} · ${q.cat}</div>
            <div class="quiz-q">${q.q}</div>
            <div class="quiz-opts" id="quizOpts">
              ${q.opts.map((o, k) => `<button class="quiz-opt" data-opt="${k}">${o}</button>`).join("")}
            </div>
            <div class="test-actions" id="quizNextWrap" style="visibility:hidden">
              <button class="btn btn-primary" id="quizNext">${i === bank.length - 1 ? "النتيجة" : "التالي"}</button>
            </div>
            <p class="result-note" id="quizWhy" style="min-height:1.5em"></p>
          </div>`);
          const btns = Array.from(mount.querySelectorAll("[data-opt]"));
          btns.forEach(btn => {
            btn.addEventListener("click", () => {
              btns.forEach(b => b.disabled = true);
              const k = +btn.dataset.opt;
              if (k === q.a) { btn.classList.add("correct"); score++; }
              else {
                btn.classList.add("wrong");
                btns[q.a].classList.add("correct");
                wrong.push({ cat: q.cat, q: q.q });
              }
              mount.querySelector("#quizWhy").textContent = q.why;
              mount.querySelector("#quizNextWrap").style.visibility = "visible";
              const next = mount.querySelector("#quizNext");
              next.focus();
              next.addEventListener("click", () => { i++; render(); });
            });
          });
        }
        render();
      });
      return api;
    }

    /* ======================================================================
       ٨) مكعبات كورسي — Corsi Block-Tapping (ذاكرة مكانية-بصرية عاملة)
       ====================================================================== */
    if (id === "corsi") {
      const layout = [
        { l: 10, t: 64 }, { l: 28, t: 16 }, { l: 48, t: 46 }, { l: 70, t: 12 },
        { l: 88, t: 42 }, { l: 18, t: 90 }, { l: 42, t: 88 }, { l: 64, t: 86 }, { l: 88, t: 76 }
      ];
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">ستضيء المكعبات واحدًا تلو الآخر بترتيب عشوائي. شاهد التسلسل ثم انقر على المكعبات بالترتيب نفسه. يزيد الطول في كل جولة، ويتوقف الاختبار بعد خطأين في الطول نفسه.</div>`,
        `<button class="btn btn-primary" data-start>ابدأ الاختبار</button>`), () => {
        let level = 2, attempt = 0, maxSpan = 0, seq = [], idx = 0, accepting = false;

        shell(`<div class="test-center">
          <div class="test-sub" id="corsiInfo">استعد…</div>
          <div class="corsi-board" id="corsiBoard" role="group" aria-label="لوحة مكعبات كورسي"></div>
          <div class="test-sub" id="corsiHint">شاهد المكعبات المضيئة ثم كرّر الترتيب</div>
        </div>`);
        const board = mount.querySelector("#corsiBoard");
        const info = mount.querySelector("#corsiInfo");
        const hint = mount.querySelector("#corsiHint");
        const blocks = layout.map((p, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "corsi-block";
          b.style.left = p.l + "%";
          b.style.top = p.t + "%";
          b.setAttribute("aria-label", "مكعّب " + arNum(i + 1));
          b.addEventListener("click", () => press(i));
          board.appendChild(b);
          return b;
        });

        function light(i, ms) {
          blocks[i].classList.add("lit");
          later(() => { blocks[i].classList.remove("lit"); }, ms);
        }

        function showSequence() {
          accepting = false;
          idx = 0;
          info.textContent = "الطول " + arNum(seq.length) + " · راقب…";
          hint.textContent = "شاهد المكعبات المضيئة";
          blocks.forEach(b => { b.disabled = true; b.classList.remove("lit"); });
          let i = 0;
          function step() {
            if (!alive) return;
            if (i >= seq.length) {
              later(() => {
                if (!alive) return;
                accepting = true;
                blocks.forEach(b => { b.disabled = false; });
                hint.textContent = "الآن كرّر الترتيب بالنقر على المكعبات";
              }, 300);
              return;
            }
            light(seq[i], 560);
            i++;
            later(step, 820);
          }
          later(step, 520);
        }

        function nextTrial() {
          if (!alive) return;
          seq = shuffle(range(9)).slice(0, level);
          showSequence();
        }

        function startLevel() {
          info.textContent = "الطول " + arNum(level) + " · المحاولة " + arNum(attempt + 1);
          hint.textContent = "استعد…";
          later(nextTrial, 620);
        }

        function press(i) {
          if (!accepting || !alive) return;
          blocks[i].classList.add("lit");
          later(() => blocks[i].classList.remove("lit"), 170);
          if (seq[idx] !== i) {
            accepting = false;
            blocks.forEach(b => { b.disabled = true; });
            attempt++;
            if (attempt >= 2) {
              finish(clamp(maxSpan / 9 * 100, 0, 100), "مدى " + arNum(maxSpan) + " مكعبات",
                `أطول تسلسل أتقنته: ${arNum(maxSpan)} مكعبات. ${normText("corsi")}`,
                "يتوقف الاختبار بعد خطأين في الطول نفسه، مثل مهام المدى المكاني المعيارية.");
            } else {
              hint.textContent = "خطأ في الترتيب — محاولة أخرى بالطول نفسه";
              later(startLevel, 1100);
            }
            return;
          }
          idx++;
          if (idx === seq.length) {
            accepting = false;
            blocks.forEach(b => { b.disabled = true; });
            maxSpan = Math.max(maxSpan, seq.length);
            attempt = 0;
            if (seq.length >= 9) {
              hint.textContent = "✓ أكملت أطول تسلسل ممكن!";
              later(() => {
                finish(100, "مدى ٩ مكعبات", `أتممت أطول تسلسل في اللوحة (٩ مكعبات). ${normText("corsi")}`);
              }, 900);
              return;
            }
            level++;
            hint.textContent = "✓ صحيح! ننتقل إلى طول أطول…";
            later(startLevel, 950);
          }
        }

        startLevel();
      });
      return api;
    }

    /* ======================================================================
       ٩) ستروب الألوان — Stroop Color–Word (التثبيط والانتباه الانتقائي)
       ====================================================================== */
    if (id === "stroop") {
      const colors = [
        { name: "أحمر", hex: "#e05252" },
        { name: "أزرق", hex: "#4f8fe8" },
        { name: "أخضر", hex: "#3fae78" },
        { name: "أصفر", hex: "#d99a1f" }
      ];
      const total = 24;
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">
          ستظهر كلمة اسمًا للون مكتوبةً بلون حبر مختلف غالبًا. <b>اختر لون الحبر الذي كُتبت به الكلمة، لا معنى الكلمة.</b> لديك ٣ ثوانٍ لكل محاولة، والسرعة والدقة كلتاهما مهمتان.
        </div>`,
        `<button class="btn btn-primary" data-start>ابدأ الاختبار</button>`), () => {
        const trials = [];
        for (let i = 0; i < total; i++) {
          const ink = Math.floor(Math.random() * 4);
          let word = ink;
          if (i % 2 === 1 || Math.random() < 0.25) {
            do { word = Math.floor(Math.random() * 4); } while (word === ink);
          }
          trials.push({ ink, word });
        }
        let t = 0, correct = 0, rts = [], answered = false, shownAt = 0;

        shell(`<div class="test-center">
          <div class="test-sub" id="stInfo">المحاولة ١ من ٢٤ · اختر لون الحبر لا معنى الكلمة</div>
          <div class="stroop-word" id="stWord" aria-live="polite">…</div>
          <div class="stroop-opts" id="stOpts">
            ${colors.map((c, k) => `<button type="button" class="stroop-opt" data-c="${k}"><i style="background:${c.hex}"></i>${c.name}</button>`).join("")}
          </div>
          <div class="test-sub" id="stFeed">السرعة مهمة، لكن الدقة أهم.</div>
        </div>`);
        const wordEl = mount.querySelector("#stWord");
        const infoEl = mount.querySelector("#stInfo");
        const feedEl = mount.querySelector("#stFeed");
        const optBtns = Array.from(mount.querySelectorAll("[data-c]"));

        function showTrial() {
          if (!alive) return;
          if (t >= total) { endTest(); return; }
          answered = false;
          const tr = trials[t];
          wordEl.textContent = colors[tr.word].name;
          wordEl.style.color = colors[tr.ink].hex;
          infoEl.textContent = "المحاولة " + arNum(t + 1) + " من " + arNum(total) + " · اختر لون الحبر";
          shownAt = Date.now();
          optBtns.forEach(b => { b.disabled = false; b.classList.remove("correct", "wrong"); });
          const cur = t;
          later(() => {
            if (!alive || cur !== t || answered) return;
            answered = true;
            t++;
            feedEl.textContent = "انتهى الوقت — ننتقل إلى التالية";
            optBtns.forEach(b => { b.disabled = true; });
            wordEl.textContent = "…";
            later(showTrial, 320);
          }, 3200);
        }

        function choose(k) {
          if (!alive || answered) return;
          answered = true;
          const tr = trials[t];
          const rt = Date.now() - shownAt;
          optBtns.forEach(b => { b.disabled = true; });
          if (k === tr.ink) {
            correct++;
            rts.push(rt);
            optBtns[k].classList.add("correct");
            feedEl.textContent = "✓ صحيح (" + arNum(Math.round(rt)) + " ملّي ثانية)";
          } else {
            optBtns[k].classList.add("wrong");
            optBtns[tr.ink].classList.add("correct");
            feedEl.textContent = "✗ الصحيح لون «" + colors[tr.ink].name + "» لا معنى «" + colors[tr.word].name + "»";
          }
          t++;
          later(showTrial, 380);
        }

        function endTest() {
          const pct = Math.round(correct / total * 100);
          const meanRt = rts.length ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length) : 0;
          let note = normText("stroop");
          if (pct >= 90) note = "تثبيط ممتاز وانتباه انتقائي قوي. " + note;
          else if (pct < 60) note = "التعارض بين المعنى واللون يُربك الانتباه؛ تدرّب بهدوء وستتحسن سريعًا. " + note;
          finish(pct, arNum(correct) + " / " + arNum(total) + " · " + arNum(meanRt) + " ملّي ث", note,
            `متوسط زمن الاستجابة للمحاولات الصحيحة: ${arNum(meanRt)} ملّي ثانية. تعارض الكلمة والمعنى مقصود في الاختبار.`);
        }

        optBtns.forEach(b => b.addEventListener("click", () => choose(+b.dataset.c)));
        later(showTrial, 650);
      });
      return api;
    }

    /* ======================================================================
       ١٠) تتبّع المسار A/B — Trail Making Test (سرعة المعالجة والمرونة)
       ====================================================================== */
    if (id === "trail") {
      const partA = range(12).map(i => ({ key: "n" + (i + 1), label: arNum(i + 1) }));
      const letters = ["أ", "ب", "ت", "ث", "ج", "ح"];
      const partB = [];
      const seqA = range(12).map(i => "n" + (i + 1));
      const seqB = [];
      for (let i = 0; i < 6; i++) {
        partB.push({ key: "n" + (i + 1), label: arNum(i + 1) });
        partB.push({ key: "l" + i, label: letters[i] });
        seqB.push("n" + (i + 1));
        seqB.push("l" + i);
      }
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">
          <b>الجزء أ:</b> انقر على الأرقام بالترتيب من ١ إلى ١٢.<br>
          <b>الجزء ب:</b> بادل بين الرقم والحرف: ١ ← أ ← ٢ ← ب ← ٣ ← ت … بأسرع ما يمكن مع تجنّب الأخطاء.
        </div>`,
        `<button class="btn btn-primary" data-start>ابدأ الجزء أ</button>`), () => {
        let part = "A";
        let order = [];
        let step = 0, errors = 0;
        let partStart = 0;
        const partTimes = { A: 0, B: 0 };
        const partErrors = { A: 0, B: 0 };

        function labelOf(key) {
          const source = part === "A" ? partA : partB;
          const f = source.find(x => x.key === key);
          return f ? f.label : "";
        }

        function endTest() {
          if (interval) { clearInterval(interval); interval = null; }
          const totalSecs = partTimes.A + partTimes.B;
          const totErr = partErrors.A + partErrors.B;
          const pct = clamp(Math.round(100 - Math.max(0, totalSecs - 25) * 0.9 - totErr * 5), 5, 100);
          let note = normText("trail");
          if (totalSecs <= 45 && totErr <= 1) note = "سرعة ومرونة ممتازتان. " + note;
          else if (pct < 40) note = "الأداء يتحسن كثيرًا بالتمرين؛ لا تستعجل وابدأ بالجزء أ وحده. " + note;
          finish(pct, arNum(totalSecs.toFixed(0)) + " ثانية", note,
            `الجزء أ: ${arNum(partTimes.A.toFixed(1))}ث · الجزء ب: ${arNum(partTimes.B.toFixed(1))}ث · مجموع الأخطاء: ${arNum(totErr)}.`);
        }

        function renderPart() {
          const source = part === "A" ? partA : partB;
          const tiles = shuffle(source);
          order = part === "A" ? seqA : seqB;
          step = 0;
          errors = 0;
          partStart = Date.now();
          shell(`<div class="test-center">
            <div class="test-sub" id="trailInfo">${part === "A" ? "الجزء أ · صِل الأرقام بالترتيب" : "الجزء ب · بادل بين الرقم والحرف: ١ ← أ ← ٢ ← ب …"}</div>
            <div class="trail-next" id="trailNext">المطلوب الآن: <b>${labelOf(order[0])}</b></div>
            <div class="trail-grid" id="trailGrid"></div>
            <div class="test-sub" id="trailStat">الزمن: ٠ث · الأخطاء: ٠</div>
          </div>`);
          const grid = mount.querySelector("#trailGrid");
          const nextEl = mount.querySelector("#trailNext");
          const statEl = mount.querySelector("#trailStat");

          function tick() {
            if (!alive) return;
            const secs = Math.floor((Date.now() - partStart) / 1000);
            statEl.textContent = "الزمن: " + arNum(secs) + "ث · الأخطاء: " + arNum(errors);
          }

          function tap(t, b) {
            if (!alive || b.classList.contains("done")) return;
            if (t.key === order[step]) {
              b.classList.add("done");
              b.disabled = true;
              step++;
              if (step >= order.length) {
                if (interval) { clearInterval(interval); interval = null; }
                partTimes[part] = Math.max(0.1, (Date.now() - partStart) / 1000);
                partErrors[part] = errors;
                if (part === "A") {
                  shell(`<div class="test-center">
                    <div class="test-display" style="color:var(--ok);font-size:2rem">✓</div>
                    <p class="test-sub">أكملت الجزء أ في ${arNum(partTimes.A.toFixed(1))} ثانية. الآن الجزء ب: بادل بين الأرقام والحروف (١ ← أ ← ٢ ← ب ← ٣ ← ت …).</p>
                    <div class="test-actions"><button class="btn btn-primary" id="trailB">ابدأ الجزء ب</button></div>
                  </div>`);
                  mount.querySelector("#trailB").addEventListener("click", () => { part = "B"; renderPart(); });
                } else {
                  endTest();
                }
              } else {
                nextEl.innerHTML = "المطلوب الآن: <b>" + labelOf(order[step]) + "</b>";
                tick();
              }
            } else {
              errors++;
              b.classList.add("wrong");
              later(() => b.classList.remove("wrong"), 320);
              tick();
            }
          }

          tiles.forEach(t => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "trail-tile";
            b.textContent = t.label;
            b.addEventListener("click", () => tap(t, b));
            grid.appendChild(b);
          });
          interval = setInterval(tick, 250);
        }

        renderPart();
      });
      return api;
    }

    /* ======================================================================
       ١١) إشارة / كفّ — Go/No-Go (كفّ الاستجابة والانتباه المستمر)
       ====================================================================== */
    if (id === "gonogo") {
      const goLetters = ["ن", "م"];
      const noLetters = ["ر", "س", "ص", "ع", "ف", "ق"];
      const total = 30;
      const trials = [];
      for (let i = 0; i < 18; i++) trials.push({ ch: goLetters[Math.floor(Math.random() * goLetters.length)], go: true });
      for (let i = 0; i < 12; i++) trials.push({ ch: noLetters[Math.floor(Math.random() * noLetters.length)], go: false });
      const deck = shuffle(trials);
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">
          سيظهر حرف واحد سريعًا في كل محاولة (٣٠ محاولة). <b>اضغط الزر الكبير أو مفتاح المسافة عند ظهور «ن» أو «م» فقط</b>، ولا تضغط عند أي حرف آخر. حاول أن تكون سريعًا ودقيقًا معًا.
        </div>`,
        `<button class="btn btn-primary" data-start>ابدأ الاختبار</button>`), () => {
        let trial = 0, correct = 0, commission = 0, omission = 0, answered = false;
        const goRts = [];
        let shownAt = 0;

        shell(`<div class="test-center">
          <div class="test-sub" id="gnInfo">المحاولة ١ من ٣٠</div>
          <div class="test-display gn-stim" id="gnStim" aria-live="polite">…</div>
          <div class="test-actions"><button class="btn btn-primary gn-btn" id="gnPress" type="button" disabled>اضغط عند «ن» أو «م» (Space)</button></div>
          <div class="test-sub" id="gnFeed">لا تضغط إذا ظهر حرف آخر</div>
        </div>`);
        const stim = mount.querySelector("#gnStim");
        const infoEl = mount.querySelector("#gnInfo");
        const feedEl = mount.querySelector("#gnFeed");
        const btn = mount.querySelector("#gnPress");

        function showTrial() {
          if (!alive) return;
          if (trial >= total) { endTest(); return; }
          const tr = deck[trial];
          answered = false;
          shownAt = Date.now();
          stim.textContent = tr.ch;
          stim.classList.remove("ok", "bad");
          stim.classList.add("show");
          infoEl.textContent = "المحاولة " + arNum(trial + 1) + " من " + arNum(total);
          btn.disabled = false;
          const cur = trial;
          later(() => {
            if (!alive || cur !== trial || answered) return;
            answered = true;
            btn.disabled = true;
            stim.classList.remove("show");
            stim.textContent = "…";
            if (tr.go) {
              omission++;
              stim.classList.add("bad");
              feedEl.textContent = "فاتتك إشارة: كان يجب الضغط على «" + tr.ch + "»";
            } else {
              correct++;
              feedEl.textContent = "✓ أحسنت، امتنعت عن الضغط";
            }
            trial++;
            later(showTrial, 430);
          }, 700);
        }

        function press() {
          if (!alive || answered || btn.disabled || trial >= total) return;
          answered = true;
          const tr = deck[trial];
          const rt = Date.now() - shownAt;
          btn.disabled = true;
          stim.classList.remove("show");
          if (tr.go) {
            correct++;
            goRts.push(rt);
            stim.classList.add("ok");
            feedEl.textContent = "✓ صحيح (" + arNum(rt) + " ملّي ثانية)";
          } else {
            commission++;
            stim.classList.add("bad");
            feedEl.textContent = "✗ لا تضغط على «" + tr.ch + "»";
          }
          trial++;
          later(() => { if (alive) { stim.textContent = "…"; stim.classList.remove("ok", "bad"); } }, 300);
          later(showTrial, 430);
        }

        function endTest() {
          const pct = Math.round(correct / total * 100);
          const mean = goRts.length ? Math.round(goRts.reduce((a, b) => a + b, 0) / goRts.length) : 0;
          let note = normText("gonogo");
          if (pct >= 88 && commission <= 2) note = "كفّ استجابة قوي وانتباه مستمر ممتاز. " + note;
          else if (commission >= 5) note = "الاندفاع واضح: خذ نصف ثانية قبل الضغط وحاول التمييز بين المطلوب والممنوع. " + note;
          finish(pct, arNum(correct) + " / " + arNum(total) + " · اندفاع " + arNum(commission), note,
            `أخطاء الاندفاع (ضغط على الممنوع): ${arNum(commission)} · إغفالات (لم تضغط على المطلوب): ${arNum(omission)} · متوسط زمن الاستجابة الصحيح: ${arNum(mean)} ملّي ثانية.`);
        }

        btn.addEventListener("click", press);
        function key(e) {
          if (e.code === "Space") { e.preventDefault(); press(); }
        }
        document.addEventListener("keydown", key);
        const oldDestroy = api.destroy;
        api.destroy = function () { document.removeEventListener("keydown", key); oldDestroy(); };

        later(showTrial, 650);
      });
      return api;
    }

    /* ======================================================================
       ١٢) زمن رد الفعل — Simple Reaction Time
       ====================================================================== */
    if (id === "react") {
      const total = 5;
      const rts = [];
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">
          ستتحول الدائرة إلى اللون الأخضر في وقت غير متوقع. اضغط عليها (أو مفتاح المسافة) بأسرع ما يمكن فور تحوّلها، ولا تضغط قبل ذلك. تُحسب خمس محاولات صحيحة.
        </div>`,
        `<button class="btn btn-primary" data-start>ابدأ الاختبار</button>`), () => {
        let trial = 0, state = "idle", waitTimer = null, shownAt = 0;

        shell(`<div class="test-center">
          <div class="test-sub" id="rtInfo">المحاولة ١ من ٥</div>
          <button type="button" class="rt-pad" id="rtPad" aria-label="اضغط عند تحوّل الدائرة إلى الأخضر"><span id="rtTxt">انتظر…</span></button>
          <div class="test-sub" id="rtFeed">لا تضغط قبل أن يتحوّل اللون</div>
        </div>`);
        const pad = mount.querySelector("#rtPad");
        const txt = mount.querySelector("#rtTxt");
        const feed = mount.querySelector("#rtFeed");
        const info = mount.querySelector("#rtInfo");

        function arm() {
          if (!alive) return;
          if (trial >= total) { endTest(); return; }
          state = "wait";
          pad.classList.remove("go", "early");
          txt.textContent = "انتظر…";
          info.textContent = "المحاولة " + arNum(trial + 1) + " من " + arNum(total);
          const delay = 1400 + Math.random() * 2200;
          waitTimer = later(() => {
            if (!alive || state !== "wait") return;
            state = "go";
            shownAt = Date.now();
            pad.classList.add("go");
            txt.textContent = "اضغط الآن!";
          }, delay);
        }

        function hit() {
          if (!alive) return;
          if (state === "wait") {
            if (waitTimer) clearTimeout(waitTimer);
            state = "early";
            pad.classList.add("early");
            txt.textContent = "مبكّر جدًا!";
            feed.textContent = "ضغطت قبل الإشارة — سنعيد المحاولة نفسها";
            later(arm, 1100);
            return;
          }
          if (state !== "go") return;
          state = "done";
          const rt = Date.now() - shownAt;
          rts.push(rt);
          trial++;
          pad.classList.remove("go");
          txt.textContent = arNum(rt) + " ملّي ث";
          feed.textContent = "✓ محاولة جيدة";
          later(arm, 950);
        }

        function endTest() {
          const avg = Math.round(rts.reduce((a, b) => a + b, 0) / rts.length);
          const best = Math.min.apply(null, rts);
          const pct = clamp(Math.round(100 - Math.max(0, avg - 180) * 0.22), 10, 100);
          let note = normText("react");
          if (avg <= 260) note = "سرعة استجابة ممتازة. " + note;
          else if (avg >= 450) note = "زمن الاستجابة أبطأ من المعتاد؛ قد يؤثر الجهاز أو التعب أو الانتباه. " + note;
          finish(pct, arNum(avg) + " ملّي ثانية", note,
            `متوسط ${arNum(total)} محاولات: ${arNum(avg)} ملّي ثانية · أسرع محاولة: ${arNum(best)} ملّي ثانية.`);
        }

        pad.addEventListener("click", hit);
        function key(e) {
          if (e.code === "Space") { e.preventDefault(); hit(); }
        }
        document.addEventListener("keydown", key);
        const oldDestroy = api.destroy;
        api.destroy = function () { document.removeEventListener("keydown", key); oldDestroy(); };

        arm();
      });
      return api;
    }

    /* ======================================================================
       ١٣) الطلاقة اللفظية الدلالية — Semantic Verbal Fluency (حيوانات / ٦٠ ث)
       ====================================================================== */
    if (id === "fluency") {
      const rawAnimals = "أسد، أسود، لبؤة، لبوه، نمر، نمور، فهد، فهود، يغور، دب، دببة، ذئب، ذياب، ثعلب، ثعالب، أرنب، أرانب، أرنبة، قطة، قطط، قط، هر، هررة، كلب، كلاب، جرو، جراء، حصان، خيول، أحصنة، فرس، أفراس، حمار، حمير، بغل، بغال، بقرة، بقر، ثور، ثيران، عجل، عجول، خروف، خراف، غنم، نعجة، نعاج، ماعز، معز، ماعزة، جدي، جداء، جمل، جمال، ناقة، نوق، فيل، فيلة، أفيال، زرافة، زرافات، غزال، غزلان، ظبي، ظباء، ريم، قرد، قرود، شمبانزي، غوريلا، بابون، سنجاب، سناجب، قنفذ، قنافذ، خفاش، خفافيش، فأر، فئران، جرذ، جرذان، كنغر، كوالا، باندا، وحيد القرن، فرس النهر، حمار وحشي، ابن عرس، ابن آوى، ضبع، ضباع، ضب، ضبان، ورل، سحلية، سحالي، حرباء، ثعبان، ثعابين، أفعى، أفاعي، حية، حيات، تمساح، تماسيح، سلحفاة، سلاحف، ضفدع، ضفادع، سمكة، أسماك، حوت، حيتان، دلفين، دلافين، قرش، قروش، أخطبوط، سردين، تونة، سلطعون، سرطان البحر، روبيان، جمبري، نجم البحر، قنديل البحر، ثعبان البحر، حصان البحر، طائر، طيور، عصفور، عصافير، حمامة، حمام، غراب، غربان، نسر، نسور، صقر، صقور، شاهين، بومة، بوم، ببغاء، ببغاوات، دجاجة، دجاج، ديك، ديوك، بطة، بط، وزة، أوز، بجعة، نعامة، نعام، طاووس، بطريق، بطاريق، نقار الخشب، نحلة، نحل، نملة، نمل، فراشة، فراشات، يعسوب، بعوضة، بعوض، ذبابة، ذباب، صرصور، صراصير، جرادة، جراد، عنكبوت، عناكب، عقرب، عقارب، خنفساء، خنافس، دودة، ديدان، حلزون، حلزونات، قملة، قمل، برغوث، براغيث، إوزة، إبل، بعير، نياق، سنور، خنزير، خنازير، خروف البحر، راكون، ظربان، سلمندر، سلمندرات، كركدن، أبو قردان، بلبل، كناري، حسون، هدهد، لقلق، مالك الحزين، أبو الحناء، دولفين، قنديل، إسفنج، مرجان، سرطان، كركديه";
      const animals = new Set(rawAnimals.split("،").map(w => normAr(w)).filter(Boolean));
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">
          اكتب أسماء <b>الحيوانات</b> التي تعرفها خلال ٦٠ ثانية، كلمةً كلمة (المفرد أو الجمع الشائع)، دون تكرار. اضغط Enter أو «أضف» بعد كل اسم. تُحتسب فقط الأسماء المعروفة في قائمة الاختبار.
        </div>`,
        `<button class="btn btn-primary" data-start>ابدأ (٦٠ ثانية)</button>`), () => {
        const found = new Set();
        let timeLeft = 60;
        const acceptedWords = [];

        shell(`<div class="test-center">
          <div class="test-sub" id="flInfo">بقي ٦٠ ثانية · ٠ حيوان</div>
          <div class="fl-input-row">
            <input class="test-input" id="flInput" type="text" autocomplete="off" aria-label="اكتب اسم حيوان" placeholder="مثال: أسد" style="letter-spacing:0;width:min(260px,100%)">
            <button class="btn btn-primary" id="flAdd" type="button">أضف</button>
          </div>
          <div class="fl-feed" id="flFeed">ابدأ بكتابة أول اسم…</div>
          <div class="fl-chips" id="flChips"></div>
          <div class="test-actions"><button class="btn" id="flDone" type="button">أنهيت الآن</button></div>
        </div>`);
        const input = mount.querySelector("#flInput");
        const infoEl = mount.querySelector("#flInfo");
        const feedEl = mount.querySelector("#flFeed");
        const chipsEl = mount.querySelector("#flChips");
        later(() => { try { input.focus(); } catch (_) {} }, 60);

        function updateInfo() {
          infoEl.textContent = "بقي " + arNum(Math.max(0, timeLeft)) + " ثانية · " + arNum(found.size) + " حيوان";
        }

        function add() {
          if (!alive) return;
          let raw = input.value.trim();
          input.value = "";
          if (!raw) return;
          let w = normAr(raw);
          if (w.length < 2) { feedEl.textContent = "اكتب اسم حيوان كاملًا"; return; }
          if (!animals.has(w) && w.startsWith("ال") && animals.has(w.slice(2))) w = w.slice(2);
          if (!animals.has(w)) {
            feedEl.textContent = "«" + raw + "» غير موجودة في قائمة الاختبار — جرّب اسم حيوان شائعًا";
            feedEl.className = "fl-feed bad";
            return;
          }
          if (found.has(w)) {
            feedEl.textContent = "«" + raw + "» مكرّرة — اذكر حيوانًا آخر";
            feedEl.className = "fl-feed bad";
            return;
          }
          found.add(w);
          acceptedWords.push(raw);
          const chip = document.createElement("span");
          chip.className = "fl-chip";
          chip.textContent = raw;
          chipsEl.appendChild(chip);
          feedEl.textContent = "✓ «" + raw + "» مقبولة";
          feedEl.className = "fl-feed ok";
          updateInfo();
        }

        function endTest() {
          if (interval) { clearInterval(interval); interval = null; }
          const n = found.size;
          const pct = clamp(Math.round(n / 25 * 100), 0, 100);
          let note = normText("fluency");
          if (n >= 25) note = "طلاقة دلالية ممتازة. " + note;
          else if (n >= 15) note = "ضمن المدى المعتاد للبالغين. " + note;
          else note = "جرّب التصنيف (ثدييات، طيور، أسماك، حشرات…) لاستدعاء عدد أكبر. " + note;
          finish(pct, arNum(n) + " حيوانًا", note,
            acceptedWords.length ? "ما كتبته: " + acceptedWords.join("، ") + "." : "لم تُدخل أي اسم هذه المرة.");
        }

        input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } });
        mount.querySelector("#flAdd").addEventListener("click", add);
        mount.querySelector("#flDone").addEventListener("click", () => { if (alive) endTest(); });
        updateInfo();
        interval = setInterval(() => {
          if (!alive) return;
          timeLeft--;
          updateInfo();
          if (timeLeft <= 0) endTest();
        }, 1000);
      });
      return api;
    }

    /* ======================================================================
       ١٤) تذكّر أزواج الكلمات — Paired Associates (ذاكرة ترابطية)
       ====================================================================== */
    if (id === "paired") {
      const PAIRS = [
        ["مفتاح", "قمر"], ["نهر", "كتاب"], ["شمس", "حصان"], ["جبل", "ساعة"],
        ["وردة", "باب"], ["بحر", "طائر"], ["مصباح", "كرسي"], ["عسل", "ريشة"]
      ];
      startIntro(intro(meta, `<div class="callout teal" style="text-align:start;max-width:560px;margin-inline:auto">
          ستظهر ٨ أزواج من الكلمات لمدة ١٥ ثانية. اربط كل كلمتين في صورة ذهنية واحدة غريبة أو مضحكة. ثم ستُعرض عليك الكلمة الأولى وتختار قرينتها الصحيحة من بين أربعة خيارات.
        </div>`,
        `<button class="btn btn-primary" data-start>ابدأ الحفظ</button>`), () => {
        let phase = "study";
        let timeLeft = 15;
        let qIndex = 0, correct = 0;
        const wrongPairs = [];
        const quiz = shuffle(PAIRS);
        const allSeconds = PAIRS.map(p => p[1]);

        shell(`<div class="test-center">
          <div class="test-sub" id="paInfo">احفظ الأزواج · بقي ١٥ ثانية</div>
          <div class="pair-grid" id="paGrid"></div>
          <div class="test-actions"><button class="btn" id="paEarly" type="button">انتهيت، ابدأ الاختبار</button></div>
        </div>`);
        const grid = mount.querySelector("#paGrid");
        const infoEl = mount.querySelector("#paInfo");
        PAIRS.forEach(p => {
          const d = document.createElement("div");
          d.className = "pair-card";
          d.innerHTML = `<b>${p[0]}</b><span>—</span><b>${p[1]}</b>`;
          grid.appendChild(d);
        });

        function toQuiz() {
          if (phase !== "study" || !alive) return;
          phase = "quiz";
          if (interval) { clearInterval(interval); interval = null; }
          renderQuestion();
        }

        function renderQuestion() {
          if (!alive) return;
          if (qIndex >= quiz.length) { endTest(); return; }
          const pair = quiz[qIndex];
          const distract = shuffle(allSeconds.filter(w => w !== pair[1])).slice(0, 3);
          const opts = shuffle([pair[1]].concat(distract));
          shell(`<div class="test-center">
            <div class="test-sub">السؤال ${arNum(qIndex + 1)} من ${arNum(quiz.length)} · الكلمة الأولى</div>
            <div class="quiz-q" style="font-size:1.3rem">ما الكلمة التي كانت مقترنة بـ «<b style="color:var(--gold-2)">${pair[0]}</b>»؟</div>
            <div class="quiz-opts" id="paOpts">
              ${opts.map((o, k) => `<button type="button" class="quiz-opt" data-o="${k}" style="text-align:center">${o}</button>`).join("")}
            </div>
          </div>`);
          const btns = Array.from(mount.querySelectorAll("#paOpts [data-o]"));
          btns.forEach(btn => {
            btn.addEventListener("click", () => {
              btns.forEach(b => { b.disabled = true; });
              const chosen = opts[+btn.dataset.o];
              if (chosen === pair[1]) {
                correct++;
                btn.classList.add("correct");
              } else {
                btn.classList.add("wrong");
                btns[opts.indexOf(pair[1])].classList.add("correct");
                wrongPairs.push(pair[0] + " — " + pair[1]);
              }
              qIndex++;
              later(renderQuestion, 620);
            });
          });
        }

        function endTest() {
          const pct = Math.round(correct / PAIRS.length * 100);
          let note = normText("paired");
          if (pct >= 85) note = "ذاكرة ترابطية ممتازة. " + note;
          else if (pct < 50) note = "حاول ربط كل زوجين في مشهد واحد؛ الربط بالمعنى أقوى من الحفظ الجاف. " + note;
          finish(pct, arNum(correct) + " / " + arNum(PAIRS.length) + " أزواج", note,
            wrongPairs.length ? "أزواج لم تُسترجع: " + wrongPairs.join("، ") + "." : "استرجعت جميع الأزواج!");
        }

        mount.querySelector("#paEarly").addEventListener("click", toQuiz);
        interval = setInterval(() => {
          if (!alive || phase !== "study") return;
          timeLeft--;
          infoEl.textContent = "احفظ الأزواج · بقي " + arNum(Math.max(0, timeLeft)) + " ثانية";
          if (timeLeft <= 0) toQuiz();
        }, 1000);
      });
      return api;
    }

    return api;
  }

  ZN.tests = {
    list,
    ageGroups: AGE_GROUPS,
    run,
    getBests: readBests,
    getMeta: (id) => listById[id],
    clearBests() { try { localStorage.removeItem(STORE_KEY); } catch (_) {} }
  };
})();
