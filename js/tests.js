/* ==========================================================================
   ذاكرة ونسيان — الاختبارات التفاعلية
   مدى الأرقام، مطابقة الأزواج، تسلسل سايمون، استرجاع الكلمات، N-Back،
   نماذج ذكاء (مصفوفات/سلاسل/تناظر/منطق)، واختبار المفاهيم.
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

  const list = [
    {
      id: "digit", name: "مدى الأرقام", icon: "⌨", tag: "ذاكرة عاملة",
      desc: "استمع إلى سلسلة أرقام ثم أعدها بالترتيب أو بالعكس. يقيس سعة الذاكرة اللفظية قصيرة الأمد.",
      duration: "٣–٥ دقائق", unit: "مدى"
    },
    {
      id: "pairs", name: "مطابقة الأزواج", icon: "▦", tag: "ذاكرة بصرية",
      desc: "اقلب البطاقات واعثر على الأزواج المتطابقة بأقل عدد من المحاولات. يقيس الذاكرة البصرية والمكانية.",
      duration: "٢–٤ دقائق", unit: "نقلة"
    },
    {
      id: "simon", name: "تسلسل سايمون", icon: "◉", tag: "تتابع",
      desc: "راقب تسلسل الأضواء وكرره. يزداد التسلسل طولًا في كل جولة. يقيس الذاكرة التسلسلية والانتباه.",
      duration: "٢–٣ دقائق", unit: "مستوى"
    },
    {
      id: "words", name: "استرجاع الكلمات", icon: "✎", tag: "ذاكرة عرضية",
      desc: "احفظ ١٢ كلمة خلال ٢٠ ثانية، ثم تعرّف عليها بين كلمات مشتتة. يقيس الترميز والاسترجاع.",
      duration: "٣ دقائق", unit: "كلمة"
    },
    {
      id: "nback", name: "اختبار N-Back", icon: "↺", tag: "ذاكرة عاملة",
      desc: "اضغط «تطابق» كلما كان الحرف الحالي مطابقًا للحرف الذي ظهر قبل نوبتين. تدريب على التحديث الذهني.",
      duration: "٣ دقائق", unit: "دقة"
    },
    {
      id: "iq", name: "نماذج ذكاء", icon: "◈", tag: "استدلال",
      desc: "٩ أسئلة في المصفوفات والسلاسل الرقمية والتناظر اللفظي والمنطق. نماذج تدريبية لا تُغني عن اختبار معياري.",
      duration: "٨–١٢ دقيقة", unit: "إجابة"
    },
    {
      id: "quiz", name: "اختبار المفاهيم", icon: "§", tag: "معرفة",
      desc: "أسئلة على المفاهيم والنظريات ومناطق المخ والأمراض والعلاج. يقيس فهمك للمحتوى لا ذاكرتك فقط.",
      duration: "١٠–١٥ دقيقة", unit: "إجابة"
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
    return `<div class="test-intro">
      <div class="big-ico">${meta.icon}</div>
      <h4>${meta.name}</h4>
      <p>${meta.desc}</p>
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
      quiz: "الهدف تعليمي: راجع الأسئلة التي أخطأت فيها عبر قسم المفاهيم والنظريات."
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

    return api;
  }

  ZN.tests = {
    list,
    run,
    getBests: readBests,
    getMeta: (id) => listById[id],
    clearBests() { try { localStorage.removeItem(STORE_KEY); } catch (_) {} }
  };
})();
