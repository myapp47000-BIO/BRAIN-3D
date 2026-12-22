/* ==========================================================================
   ذاكرة ونسيان — بيانات قسم تشريح الدماغ والأعصاب (عربي / فرنسي)
   أنواع الحسّ ومساراتها، النواقل العصبية، أجزاء الخريطة التشريحية،
   وبطاقات النسيج العصبي والأعصاب القحفية والشوكية.
   قيم السرعات والأزمنة تقديرية تعليمية لا تشخيصية.
   ========================================================================== */
window.ZN = window.ZN || {};
(function () {
  "use strict";

  const txt = {
    kicker: { ar: "العصب · التشريح والوظيفة", fr: "Nerf · anatomie et fonction" },
    title: { ar: "تشريح الدماغ والأعصاب: <em>من المنبّه</em> إلى <em>الإحساس</em>", fr: "Anatomie du cerveau et des nerfs : <em>du stimulus</em> à <em>la sensation</em>" },
    lead: {
      ar: "أربع نوافذ تفاعلية: كيف يتحوّل المنبّه إلى إحساس ويسير عبر الأعصاب إلى القشرة، وكيف ينشأ كمون الفعل على المحور العصبي، وكيف تنتقل الإشارة عبر المشبك بالنواقل العصبية، ثم خريطة تشريحية لأجزاء الدماغ والحبل الشوكي والأعصاب.",
      fr: "Quatre fenêtres interactives : comment un stimulus devient une sensation et voyage par les nerfs jusqu'au cortex, comment naît le potentiel d'action sur l'axone, comment le signal traverse la synapse via les neurotransmetteurs, puis une carte anatomique du cerveau, de la moelle et des nerfs."
    },
    tabSense: { ar: "محاكاة الإحساس", fr: "Simulation des sens" },
    tabAp: { ar: "السيالة العصبية", fr: "Influx nerveux" },
    tabSyn: { ar: "المشبك والنواقل", fr: "Synapse et neurotransmetteurs" },
    tabMap: { ar: "خريطة التشريح", fr: "Carte d'anatomie" },
    disclaimer: {
      ar: "نماذج ومحاكاة تعليمية مبسّطة لأغراض الفهم: السرعات والأزمنة تقديرية وتختلف حسب نوع الليف والمسافة والعمر والحرارة. لا تُستخدم للتشخيص ولا لتحديد جرعات دوائية.",
      fr: "Modèles et simulations pédagogiques simplifiés : vitesses et délais sont indicatifs et varient selon le type de fibre, la distance, l'âge et la température. Ni diagnostic ni posologie."
    },

    /* ---------- محاكاة الإحساس ---------- */
    senseType: { ar: "نوع الحسّ", fr: "Type de sens" },
    senseHint: {
      ar: "اختر نوع الحسّ واضبط شدة المنبّه ثم اضغط «نبّه» لتتبع السيالة من المستقبل الحسّي إلى القشرة. جرّب المخدّر الموضعي أو إتلاف الميلين لترى أثرهما.",
      fr: "Choisissez un sens, réglez l'intensité puis appuyez sur « Stimuler » pour suivre le signal du récepteur au cortex. Essayez l'anesthésique local ou l'atteinte de la myéline."
    },
    intensity: { ar: "شدة المنبّه", fr: "Intensité du stimulus" },
    senseThreshold: { ar: "العتبة", fr: "Seuil" },
    belowThreshold: { ar: "تحت العتبة", fr: "Sous le seuil" },
    myelin: { ar: "حالة الميلين", fr: "État de la myéline" },
    myelinOk: { ar: "سليم", fr: "Intacte" },
    myelinBad: { ar: "متضرر", fr: "Endommagée" },
    anesthetic: { ar: "مخدّر موضعي", fr: "Anesthésique local" },
    on: { ar: "مفعّل", fr: "Activé" },
    off: { ar: "غير مفعّل", fr: "Désactivé" },
    fire: { ar: "نبّه", fr: "Stimuler" },
    readings: { ar: "القراءات", fr: "Lecture" },
    rdSpeed: { ar: "السرعة التقديرية", fr: "Vitesse estimée" },
    rdLatency: { ar: "زمن الوصول التقديري", fr: "Latence estimée" },
    rdStatus: { ar: "الحالة", fr: "État" },
    rdPerception: { ar: "الإحساس المُدرَك", fr: "Sensation perçue" },
    rdFreq: { ar: "الترميز الترددي", fr: "Codage en fréquence" },
    unitMs: { ar: "مللي ثانية", fr: "ms" },
    unitMps: { ar: "م/ث", fr: "m/s" },
    unitHz: { ar: "نبضة/ث", fr: "impulsions/s" },
    stIdle: { ar: "بانتظار منبّه", fr: "En attente d'un stimulus" },
    stRun: { ar: "السيالة العصبية في الطريق إلى القشرة…", fr: "L'influx nerveux est en route vers le cortex…" },
    stBelow: { ar: "منبّه ضعيف تحت العتبة — لا كمون فعل ولا إحساس", fr: "Stimulus faible sous le seuil — aucun potentiel d'action, aucune sensation" },
    stAnes: { ar: "محجوب بالمخدّر الموضعي: إغلاق قنوات Na⁺ يمنع توليد الكمون ونقله", fr: "Bloqué par l'anesthésique local : la fermeture des canaux Na⁺ empêche la naissance et la propagation du potentiel" },
    stDemy: { ar: "يصل أبطأ: فقدان الميلين يقلّل سرعة التوصيل ويشتّت التوقيت", fr: "Arrive plus lentement : la perte de myéline réduit la vitesse et brouille le timing" },
    stOk: { ar: "الإحساس يصل إلى القشرة في الزمن المتوقع", fr: "La sensation atteint le cortex dans le délai attendu" },
    stNoReach: { ar: "الإشارة لا تصل إلى القشرة", fr: "Le signal n'atteint pas le cortex" },
    legendReceptor: { ar: "مستقبل حسي", fr: "Récepteur" },
    legendFlow: { ar: "اتجاه السيالة", fr: "Sens du signal" },

    /* ---------- السيالة العصبية ---------- */
    apTypeHint: {
      ar: "اضغط «نبّه» لترى كمون الفعل: إذا بلغ المنبّه العتبة (\u2066−55 mV\u2069) تنفتح قنوات Na⁺ وتنطلق إزالة الاستقطاب، ثم يعيد K⁺ الاستقطاب ويحدث فرط استقطاب مؤقت. جرّب حالة الميلين و«تنبيه متكرر» لملاحظة الفترة الحرارية.",
      fr: "Appuyez sur « Stimuler » pour voir le potentiel d'action : si le stimulus atteint le seuil (−55 mV), les canaux Na⁺ s'ouvrent et la dépolarisation part, puis K⁺ repolarise avec une brève hyperpolarisation. Essayez l'état de la myéline et « Stimulations répétées » pour la période réfractaire."
    },
    apStimulus: { ar: "شدة التنبيه", fr: "Intensité du stimulus" },
    apRepeat: { ar: "تنبيه متكرر", fr: "Stimulations répétées" },
    apAxon: { ar: "المحور العصبي", fr: "Axone" },
    apNode: { ar: "عقدة رانفييه", fr: "Nœud de Ranvier" },
    apMembrane: { ar: "غشاء المحور", fr: "Membrane de l'axone" },
    apGraphTime: { ar: "الزمن (مللي ثانية)", fr: "Temps (ms)" },
    apGraphVolt: { ar: "كمون الغشاء (mV)", fr: "Potentiel de membrane (mV)" },
    apRestLbl: { ar: "راحة \u2066−70\u2069", fr: "Repos −70" },
    apThreshLbl: { ar: "عتبة \u2066−55\u2069", fr: "Seuil −55" },
    apPeakLbl: { ar: "ذروة \u2066+30\u2069", fr: "Pic +30" },
    apHyperLbl: { ar: "فرط استقطاب", fr: "Hyperpolarisation" },
    apIn: { ar: "Na⁺ يدخل", fr: "Na⁺ entre" },
    apOut: { ar: "K⁺ يخرج", fr: "K⁺ sort" },
    apMyelinOk: { ar: "مُتَمَيِّلِن", fr: "Myélinisé" },
    apMyelinBad: { ar: "متضرر", fr: "Endommagé" },
    apMyelinNone: { ar: "غير مُمَيَّلِن", fr: "Non myélinisé" },
    apStateWait: { ar: "بانتظار تنبيه", fr: "En attente d'un stimulus" },
    apStateGraded: { ar: "كمون متدرّج تحت العتبة — لا كمون فعل", fr: "Potentiel gradué sous le seuil — pas de potentiel d'action" },
    apStateAP: { ar: "كمون فعل كامل (\u2066+30 mV\u2069)", fr: "Potentiel d'action complet (+30 mV)" },
    apStateRefractory: { ar: "فترة حرارية: التنبيه لم يُنتج كمون فعل جديدًا", fr: "Période réfractaire : le stimulus n'a pas produit de nouveau potentiel" },
    apStateRepeat: { ar: "تنبيهات متكررة: لاحظ الفترة الحرارية بين الكمونات", fr: "Stimulations répétées : observez la période réfractaire entre les potentiels" },
    apModeSalt: { ar: "قفز بين عُقد رانفييه (توصيل ملحي)", fr: "Saut de nœud en nœud de Ranvier (conduction saltatoire)" },
    apModeLeak: { ar: "انتشار بطيء مع تسرّب الشحنات", fr: "Propagation lente avec fuite de charges" },
    apModeCont: { ar: "انتشار مستمر بطيء على طول الغشاء", fr: "Propagation continue lente le long de la membrane" },
    apRdPeak: { ar: "الذروة المحققة", fr: "Pic atteint" },
    apRdBand: { ar: "الكمون", fr: "Potentiel" },
    apRdSpeed: { ar: "سرعة التوصيل التقديرية", fr: "Vitesse de conduction estimée" },
    apRdMode: { ar: "نمط الانتشار", fr: "Mode de propagation" },
    apRdState: { ar: "الاستجابة", fr: "Réponse" },
    apRdRefractory: { ar: "الفترة الحرارية", fr: "Période réfractaire" },
    apRefractoryTxt: { ar: "بعد كل كمون فعل تمر الخلية بفترة حرارية مطلقة ثم نسبية؛ خلالها يصعب أو يستحيل إطلاق كمون جديد، مما يحدّ من التكرار ويضمن اتجاه الانتشار.", fr: "Après chaque potentiel d'action, la cellule traverse une période réfractaire absolue puis relative : un nouveau potentiel est difficile ou impossible, ce qui limite la fréquence et impose le sens de propagation." },
    apMyelinTxt: { ar: "الميلين عازل كهربائي يرفع سرعة التوصيل من نحو 1 م/ث في الليف غير المُمَيَّلِن إلى 70–120 م/ث في الألياف الكبيرة؛ وتلفه يبطّئ التوصيل وقد يقطع الإشارة.", fr: "La myéline, isolant électrique, porte la vitesse de conduction d'environ 1 m/s dans une fibre non myélinisée à 70–120 m/s dans les grosses fibres ; son atteinte ralentit la conduction et peut l'interrompre." },

    /* ---------- المشبك والنواقل ---------- */
    synType: { ar: "الناقل العصبي", fr: "Neurotransmetteur" },
    synHint: {
      ar: "اختر ناقلًا ثم اضغط «أطلق الحويصلات». جرّب بعدها حجب إعادة القبض، أو حاصر المستقبلات، أو ذيفانًا يمنع الإطلاق لترى الفرق في مستوى الناقل وتأثيره على الغشاء بعد المشبكي.",
      fr: "Choisissez un neurotransmetteur puis appuyez sur « Libérer les vésicules ». Essayez ensuite le blocage du recaptage, l'antagoniste des récepteurs ou une toxine bloquant la libération pour comparer concentration et effet post-synaptique."
    },
    synFire: { ar: "أطلق الحويصلات", fr: "Libérer les vésicules" },
    synReuptake: { ar: "حجب إعادة القبض", fr: "Bloquer le recaptage" },
    synReceptorBlock: { ar: "حاصر المستقبلات", fr: "Bloquer les récepteurs" },
    synToxin: { ar: "ذيفان يمنع الإطلاق", fr: "Toxine bloquant la libération" },
    synPresyn: { ar: "نهاية قبل مشبكية", fr: "Terminal présynaptique" },
    synCleft: { ar: "شق مشبكي", fr: "Fente synaptique" },
    synPostsyn: { ar: "غشاء بعد مشبكي", fr: "Membrane post-synaptique" },
    synVes: { ar: "حويصلات", fr: "Vésicules" },
    synReceptorLbl: { ar: "مستقبلات", fr: "Récepteurs" },
    synReuptakeLbl: { ar: "ناقل إعادة القبض", fr: "Transporteur de recaptage" },
    synRdBand: { ar: "الناقل", fr: "Neurotransmetteur" },
    synRdEffect: { ar: "تأثير الغشاء بعد المشبكي", fr: "Effet post-synaptique" },
    synRdLevel: { ar: "مستوى الناقل في الشق", fr: "Niveau dans la fente" },
    synRdState: { ar: "الحالة", fr: "État" },
    synRdNote: { ar: "ملاحظة", fr: "À retenir" },
    synEPSP: { ar: "EPSP: إزالة استقطاب (إثارة)", fr: "EPSP : dépolarisation (excitation)" },
    synIPSP: { ar: "IPSP: فرط استقطاب (تثبيط)", fr: "IPSP : hyperpolarisation (inhibition)" },
    synMod: { ar: "تعديل بطيء عبر مستقبلات مقترنة ببروتين G", fr: "Modulation lente via récepteurs couplés aux protéines G" },
    synNone: { ar: "لا استجابة", fr: "Aucune réponse" },
    synLow: { ar: "منخفض", fr: "Faible" },
    synHigh: { ar: "مرتفع", fr: "Élevé" },
    synAccum: { ar: "متراكم (إعادة القبض محجوبة)", fr: "Accumulé (recaptage bloqué)" },
    synIdle: { ar: "في الراحة — حويصلات جاهزة في النهاية قبل المشبكية", fr: "Au repos — vésicules prêtes dans le terminal présynaptique" },
    synWait: { ar: "اضغط «أطلق الحويصلات» لرؤية انتقال الإشارة", fr: "Appuyez sur « Libérer les vésicules » pour voir la transmission" },
    synStRelease: { ar: "اندفاع Ca²⁺ ← اندماج الحويصلات وإطلاق الناقل إلى الشق", fr: "Afflux de Ca²⁺ → fusion des vésicules et libération dans la fente" },
    synStBind: { ar: "انتشار الناقل وارتباطه بالمستقبلات بعد المشبكية", fr: "Diffusion et liaison aux récepteurs post-synaptiques" },
    synStEffect: { ar: "فتح قنوات أيونية وتوليد استجابة بعد مشبكية", fr: "Ouverture des canaux ioniques et réponse post-synaptique" },
    synStClear: { ar: "إعادة قبض الناقل وإنهاء الإشارة", fr: "Recaptage du transmetteur et fin du signal" },
    synStToxin: { ar: "الذيفان يمنع اندماج الحويصلات: لا إطلاق للناقل", fr: "La toxine empêche la fusion des vésicules : aucune libération" },
    synStBlocked: { ar: "الناقل يُطلق لكن حاصر المستقبلات يشغل المواقع: لا استجابة", fr: "Le transmetteur est libéré mais l'antagoniste occupe les sites : aucune réponse" },
    synStReuptake: { ar: "إعادة القبض محجوبة: الناقل يتراكم ويطول تأثيره", fr: "Recaptage bloqué : le transmetteur s'accumule et son effet se prolonge" },
    synSpeedNote: { ar: "بدون حاصر: شدة الاستجابة تتبع كمية الناقل المرتبط", fr: "Sans antagoniste : l'amplitude de la réponse suit la quantité liée" },

    /* ---------- خريطة التشريح ---------- */
    mapTitle: { ar: "خريطة تشريحية تفاعلية", fr: "Carte anatomique interactive" },
    mapLead: {
      ar: "انقر على أي جزء من الرسم (أو اختره من القائمة) لتقرأ وظيفته وأهميته السريرية. الرسم تخطيطي مبسّط لمنظر جانبي للدماغ والحبل الشوكي والأعصاب الطرفية.",
      fr: "Cliquez sur une partie du schéma (ou choisissez-la dans la liste) pour lire ses fonctions et son intérêt clinique. Le dessin est une vue latérale schématique du cerveau, de la moelle et des nerfs périphériques."
    },
    mapAria: { ar: "خريطة تفاعلية للدماغ والحبل الشوكي والأعصاب", fr: "Carte interactive du cerveau, de la moelle épinière et des nerfs" },
    mapHint: { ar: "انقر على أي جزء من الرسم لاستكشافه", fr: "Cliquez sur une partie du schéma pour l'explorer" },
    partsLabel: { ar: "أجزاء الخريطة", fr: "Parties de la carte" },
    partFns: { ar: "أبرز الوظائف", fr: "Fonctions principales" },
    partClinic: { ar: "أهمية سريرية", fr: "Intérêt clinique" },
    partPick: { ar: "اختر جزءًا", fr: "Choisissez une partie" },
    cellsTitle: { ar: "أساسيات النسيج العصبي والأعصاب", fr: "Bases du tissu nerveux et des nerfs" },
    cellsLead: { ar: "بطاقات موجزة تجمع ما تحتاج معرفته عن العصبون والميلين والأعصاب القحفية والشوكية.", fr: "Fiches synthétiques sur le neurone, la myéline et les nerfs crâniens et spinaux." }
  };

  /* --------------------------------------------------------------------------
     أنواع الحسّ: المستقبل → العصب → المرحّل → المهاد → القشرة
     speed: m/s تقديرية لليف المُمَيَّلن، latency: ms تقديرية، threshold: %
     -------------------------------------------------------------------------- */
  const stimuli = [
    {
      id: "touch", icon: "✋", color: "#5fd6c6", speed: 55, latency: 25, threshold: 15,
      ar: "اللمس", fr: "Toucher",
      nodes: {
        ar: ["مستقبلات لمسية في الجلد", "عصب حسي ← عقدة الجذر الظهراني", "الحبل الشوكي (الأعمدة الخلفية)", "المهاد (النواة البطنية الخلفية الوحشية)", "القشرة الحسية الجسدية الأولية"],
        fr: ["Récepteurs tactiles de la peau", "Nerf sensitif → ganglion spinal", "Moelle épinière (colonnes postérieures)", "Thalamus (noyau ventro-postéro-latéral)", "Cortex somatosensoriel primaire"]
      },
      sensation: { ar: "لمس خفيف أو ضغط على الجلد", fr: "Toucher léger ou pression sur la peau" },
      expl: {
        ar: "ألياف Aβ كبيرة ومُمَيَّلنة: توصيل سريع (≈ 40–70 م/ث) ودقة مكانية عالية. مسار العمودين الخلفيين ينقل اللمس والاهتزاز والوضع.",
        fr: "Fibres Aβ larges et myélinisées : conduction rapide (≈ 40–70 m/s) et bonne localisation. La voie des colonnes postérieures transporte le toucher, la vibration et la proprioception."
      },
      sens: { ar: "لمس خفيف", fr: "Toucher léger" }
    },
    {
      id: "pain", icon: "⚡", color: "#e69090", speed: 8, latency: 180, threshold: 18,
      ar: "الألم", fr: "Douleur",
      nodes: {
        ar: ["مستقبلات ألم حرّة (نوسيسيبتور)", "ألياف Aδ وC ← عقدة الجذر الظهراني", "القرن الخلفي للحبل ← السبيل الشوكي المهادي", "المهاد", "القشرة الحسية + الجزيرة والقشرة الحزامية"],
        fr: ["Nocicepteurs libres", "Fibres Aδ et C → ganglion spinal", "Corne postérieure → faisceau spinothalamique", "Thalamus", "Cortex somatosensoriel + insula et cortex cingulaire"]
      },
      sensation: { ar: "ألم حادّ ثم حارق", fr: "Douleur vive puis brûlante" },
      expl: {
        ar: "ألياف Aδ رقيقة مُمَيَّلنة (5–30 م/ث) وألياف C غير مُمَيَّلنة (0.5–2 م/ث)، ولذلك يبدأ الألم حادًّا ثم يتبعه ألم حارق أبطأ. الجزيرة والحزامية تضيفان البعد الانفعالي.",
        fr: "Fibres Aδ fines myélinisées (5–30 m/s) et fibres C non myélinisées (0,5–2 m/s) : la douleur est d'abord vive, puis brûlante et plus lente. Insula et cortex cingulaire ajoutent la dimension émotionnelle."
      },
      sens: { ar: "ألم", fr: "Douleur" }
    },
    {
      id: "heat", icon: "♨", color: "#f0a06a", speed: 11, latency: 210, threshold: 18,
      ar: "الحرارة", fr: "Température",
      nodes: {
        ar: ["مستقبلات حرارية (قنوات TRPV)", "ألياف Aδ/C ← عقدة الجذر الظهراني", "القرن الخلفي ← السبيل الشوكي المهادي", "المهاد", "القشرة الحسية + الجزيرة"],
        fr: ["Thermorécepteurs (canaux TRPV)", "Fibres Aδ/C → ganglion spinal", "Corne postérieure → faisceau spinothalamique", "Thalamus", "Cortex somatosensoriel + insula"]
      },
      sensation: { ar: "حرارة أو برودة (أو ألم حراري إن اشتدّت)", fr: "Chaleur ou froid (ou douleur thermique si intense)" },
      expl: {
        ar: "الحرارة الشديدة تنشّط مستقبلات الألم أيضًا، ولذلك قد يشعر المرء بحرارة «مؤلمة». الإحساس بالبرودة يسلك مسارًا مشابهًا عبر ألياف Aδ وC.",
        fr: "Une chaleur intense active aussi les nocicepteurs : d'où une sensation de chaleur « douloureuse ». Le froid suit une voie voisine par fibres Aδ et C."
      },
      sens: { ar: "حرارة", fr: "Chaleur" }
    },
    {
      id: "vision", icon: "◉", color: "#a99bff", speed: 30, latency: 45, threshold: 15,
      ar: "الرؤية", fr: "Vision",
      nodes: {
        ar: ["مستقبلات ضوئية في الشبكية (عصي ومخاريط)", "خلايا عقدية ← العصب البصري (CN II) والتصالب", "النواة الركبية الوحشية في المهاد", "القشرة البصرية الأولية (القذالية)", "مسارات بصرية ثانوية (شكل/حركة/لون)"],
        fr: ["Photorécepteurs de la rétine (bâtonnets et cônes)", "Cellules ganglionnaires → nerf optique (II) et chiasma", "Noyau géniculé latéral du thalamus", "Cortex visuel primaire (occipital)", "Aires visuelles supérieures (forme/mouvement/couleur)"]
      },
      sensation: { ar: "صورة مرئية: لون وشكل وحركة", fr: "Image visuelle : couleur, forme et mouvement" },
      expl: {
        ar: "العصب البصري امتداد للجهاز العصبي المركزي ومُمَيَّلن جزئيًا؛ جزء من التأخير يحدث داخل الشبكية نفسها حيث تُعالَج الإشارة قبل انطلاقها.",
        fr: "Le nerf optique est un prolongement du SNC partiellement myélinisé ; une partie du délai se produit dans la rétine elle-même, où le signal est traité avant de partir."
      },
      sens: { ar: "رؤية", fr: "Vision" }
    },
    {
      id: "sound", icon: "♪", color: "#7fb3ff", speed: 30, latency: 18, threshold: 15,
      ar: "الصوت", fr: "Son",
      nodes: {
        ar: ["خلايا شعرية في القوقعة (الأذن الداخلية)", "العصب الدهليزي القوقعي (CN VIII) ← العقدة الحلزونية", "نوى القوقعة ثم الأجسام الرباعية السفلية (جذع الدماغ)", "الجسم الركبي الإنسي في المهاد", "القشرة السمعية الأولية (الفص الصدغي)"],
        fr: ["Cellules ciliées de la cochlée (oreille interne)", "Nerf vestibulo-cochléaire (VIII) → ganglion spiral", "Noyaux cochléaires puis colliculus inférieur (tronc cérébral)", "Corps géniculé médian du thalamus", "Cortex auditif primaire (lobe temporal)"]
      },
      sensation: { ar: "صوت: نغمة وشدة واتجاه", fr: "Son : hauteur, intensité et localisation" },
      expl: {
        ar: "تحويل ميكانيكي في القوقعة ثم ترميز ترددي على طول العصب السمعي (≈ 20–40 م/ث). مسار السمع يمر بجذع الدماغ قبل المهاد، ولذلك يستطيع الدماغ تحديد اتجاه الصوت مبكرًا.",
        fr: "Transduction mécanique dans la cochlée puis codage en fréquence le long du nerf auditif (≈ 20–40 m/s). La voie auditive passe par le tronc cérébral avant le thalamus, ce qui permet de localiser un son très tôt."
      },
      sens: { ar: "صوت", fr: "Son" }
    },
    {
      id: "smell", icon: "❀", color: "#7ed6a5", speed: 0.6, latency: 280, threshold: 15,
      ar: "الرائحة", fr: "Odorat",
      nodes: {
        ar: ["مستقبلات شمية في الظهارة الأنفية", "العصب الشمي (CN I) ← البصلة الشمية", "القشرة الشمية الأولية (دون مرور إلزامي بالمهاد)", "اللوزة والقشرة الأنفية الداخلية", "الحُصين — ذاكرة الرائحة"],
        fr: ["Récepteurs olfactifs de l'épithélium nasal", "Nerf olfactif (I) → bulbe olfactif", "Cortex olfactif primaire (sans relais thalamique obligatoire)", "Amygdale et cortex entorhinal", "Hippocampe — mémoire des odeurs"]
      },
      sensation: { ar: "رائحة، مع استرجاع انفعالي سريع لذكرى", fr: "Odeur, avec rappel émotionnel rapide d'un souvenir" },
      expl: {
        ar: "المسار الشمي فريد: يبلغ القشرة الشمية واللوزة دون المرور الإلزامي بالمهاد، وأليافه غير مُمَيَّلنة بطيئة (≈ 0.2–2 م/ث)؛ لذلك يرتبط بالذكريات الانفعالية ارتباطًا مباشرًا.",
        fr: "Voie olfactive unique : elle atteint le cortex olfactif et l'amygdale sans relais thalamique obligatoire ; ses fibres non myélinisées sont lentes (≈ 0,2–2 m/s), d'où son lien direct avec les souvenirs émotionnels."
      },
      sens: { ar: "رائحة", fr: "Odeur" }
    }
  ];

  /* --------------------------------------------------------------------------
     النواقل العصبية: excit = EPSP، inhib = IPSP، mod = تعديل بطيء
     -------------------------------------------------------------------------- */
  const transmitters = [
    {
      id: "glutamate", color: "#f0c987", kind: "excit",
      ar: "غلوتامات", fr: "Glutamate",
      typeAr: "مثير رئيسي", typeFr: "Excitateur principal",
      receptorAr: "AMPA / NMDA", receptorFr: "AMPA / NMDA",
      descAr: "الناقل المثير الرئيسي في الدماغ؛ يفتح قنوات Na⁺ وCa²⁺ عبر مستقبلات AMPA وNMDA فيُنتج EPSP.",
      descFr: "Principal neurotransmetteur excitateur du cerveau ; ouvre les canaux Na⁺ et Ca²⁺ via les récepteurs AMPA et NMDA, produisant un EPSP.",
      noteAr: "أساس التعلم والتذكر (التقوية طويلة الأمد LTP)؛ فرط فعاليته قد يؤدي إلى سُمّية إثارية.",
      noteFr: "Base de l'apprentissage et de la mémoire (potentialisation à long terme, LTP) ; un excès peut causer une excitotoxicité."
    },
    {
      id: "gaba", color: "#7fb3ff", kind: "inhib",
      ar: "GABA", fr: "GABA",
      typeAr: "مثبط رئيسي", typeFr: "Inhibiteur principal",
      receptorAr: "GABA-A / GABA-B", receptorFr: "GABA-A / GABA-B",
      descAr: "الناقل المثبط الرئيسي في الدماغ؛ يفتح قنوات Cl⁻ عبر مستقبل GABA-A فيُفرط استقطاب الغشاء ويُنتج IPSP.",
      descFr: "Principal neurotransmetteur inhibiteur du cerveau ; ouvre les canaux Cl⁻ via le récepteur GABA-A, hyperpolarise la membrane et produit un IPSP.",
      noteAr: "مهدّئات مثل البنزوديازيبينات تعزّز فعله؛ نقص فعاليته مرتبط بالقلق والصرع.",
      noteFr: "Les sédatifs comme les benzodiazépines renforcent son action ; un déficit d'activité est lié à l'anxiété et à l'épilepsie."
    },
    {
      id: "acetylcholine", color: "#5fd6c6", kind: "excit",
      ar: "أستيل كولين", fr: "Acétylcholine",
      typeAr: "مثير (وصل عضلي عصبي)", typeFr: "Excitateur (jonction neuromusculaire)",
      receptorAr: "نيكوتينية / مسكارينية", receptorFr: "Nicotiniques / muscariniques",
      descAr: "ناقل الوصل العصبي-العضلي والجهاز العصبي الذاتي، ويسهم في الانتباه والذاكرة عبر مستقبلات نيكوتينية ومسكارينية.",
      descFr: "Transmetteur de la jonction neuromusculaire et du système nerveux autonome ; contribue à l'attention et à la mémoire via des récepteurs nicotiniques et muscariniques.",
      noteAr: "تتحلله الكولينستراز؛ مثبطات الكولينستراز (مثل الدونيبيزيل) ترفع مستواه في ألزهايمر.",
      noteFr: "Dégradée par la cholinestérase ; les inhibiteurs de la cholinestérase (comme le donépézil) augmentent son niveau dans l'Alzheimer."
    },
    {
      id: "dopamine", color: "#e69090", kind: "mod",
      ar: "دوبامين", fr: "Dopamine",
      typeAr: "معدّل", typeFr: "Modulateur",
      receptorAr: "D1–D5 (مقترنة بـ G)", receptorFr: "D1–D5 (couplés à G)",
      descAr: "ينقل إشارات المكافأة والدافعية واختيار الحركة عبر مستقبلات D1–D5 المقترنة ببروتين G؛ تأثيره بطيء ومعدِّل لا EPSP/IPSP بسيط.",
      descFr: "Transmet les signaux de récompense, de motivation et de choix du mouvement via les récepteurs D1–D5 couplés à G ; son effet est lent et modulateur, non un simple EPSP/IPSP.",
      noteAr: "زيادته في مسار المكافأة أساس الإدمان؛ ونقصه في الجسم المخطط أساس باركنسون.",
      noteFr: "Son excès dans le circuit de récompense est au cœur de l'addiction ; son déficit dans le striatum est au cœur de la maladie de Parkinson."
    },
    {
      id: "serotonin", color: "#a99bff", kind: "mod",
      ar: "سيروتونين", fr: "Sérotonine",
      typeAr: "معدّل", typeFr: "Modulateur",
      receptorAr: "5-HT (معظمها مقترن بـ G)", receptorFr: "5-HT (majoritairement couplés à G)",
      descAr: "ينظّم المزاج والنوم والشهية والإحساس بالألم عبر مستقبلات 5-HT متعددة، معظمها مقترنة ببروتين G.",
      descFr: "Régule l'humeur, le sommeil, l'appétit et la sensibilité à la douleur via de multiples récepteurs 5-HT, majoritairement couplés à G.",
      noteAr: "مضادات الاكتئاب (SSRI) تمنع إعادة قبضه؛ وتختلف تأثيرات مستقبلاته حسب النوع والموقع.",
      noteFr: "Les antidépresseurs (ISRS) bloquent son recaptage ; les effets de ses récepteurs varient selon le type et le site."
    },
    {
      id: "norepinephrine", color: "#e8a87c", kind: "mod",
      ar: "نورأدرينالين", fr: "Noradrénaline",
      typeAr: "معدّل", typeFr: "Modulateur",
      receptorAr: "α / β أدرينالية", receptorFr: "α / β adrénergiques",
      descAr: "يزيد اليقظة والانتباه والاستجابة للتوتر عبر مستقبلات α وβ الأدرينالية، ويُفرز من نوى جذع الدماغ.",
      descFr: "Augmente l'éveil, l'attention et la réponse au stress via les récepteurs α et β adrénergiques ; sécrétée par des noyaux du tronc cérébral.",
      noteAr: "موضع أسود (لوكوس كيروليوس) مصدره الرئيسي في الدماغ ويرسل إسقاطات واسعة للقشرة والحُصين.",
      noteFr: "Le locus cœruleus est sa principale source cérébrale et projette largement vers le cortex et l'hippocampe."
    }
  ];

  /* --------------------------------------------------------------------------
     أجزاء الخريطة التشريحية
     -------------------------------------------------------------------------- */
  const parts = [
    {
      id: "frontal", color: "#d9b370", ar: "الفص الجبهي", fr: "Lobe frontal",
      descAr: "أكبر الفصوص، يقع أمام الشق المركزي؛ يشمل القشرة الحركية الأولية والقشرة الجبهية الأمامية المسؤولة عن التخطيط والتحكم التنفيذي والذاكرة العاملة.",
      descFr: "Le plus grand lobe, en avant du sillon central ; il comprend le cortex moteur primaire et le cortex préfrontal, responsable de la planification, du contrôle exécutif et de la mémoire de travail.",
      fnAr: ["الحركة الإرادية والتخطيط الحركي", "الذاكرة العاملة والتحكم التنفيذي", "تكوين الكلام (منطقة بروكا) وتنظيم السلوك"],
      fnFr: ["Mouvement volontaire et planification motrice", "Mémoire de travail et contrôle exécutif", "Production de la parole (aire de Broca) et régulation du comportement"],
      clinicAr: "إصاباته تُحدث تغيّرًا في الشخصية وضعفًا في التخطيط والكبح، وقد تسبب شللًا نصفيًا مقابلًا إذا أصابت القشرة الحركية.",
      clinicFr: "Ses lésions modifient la personnalité et affaiblissent planification et inhibition ; elles peuvent causer une hémiplégie controlatérale si le cortex moteur est atteint."
    },
    {
      id: "parietal", color: "#7fb3ff", ar: "الفص الجداري", fr: "Lobe pariétal",
      descAr: "خلف الشق المركزي؛ يضم القشرة الحسية الجسدية الأولية ويدمج الحسّ والانتباه المكاني ويكمّل معالجة الصورة البصرية مع الجبهي.",
      descFr: "En arrière du sillon central ; il abrite le cortex somatosensoriel primaire et intègre sensorialité et attention spatiale.",
      fnAr: ["الإحساس الجسدي: اللمس والوضع والحرارة", "تكامل الحواس والانتباه المكاني", "إدراك الجسم والفضاء والتوجّه"],
      fnFr: ["Sensibilité corporelle : toucher, position, température", "Intégration multisensorielle et attention spatiale", "Perception du corps, de l'espace et orientation"],
      clinicAr: "إصابة الجانب الأيمن قد تسبب إهمالًا شقيًا (تجاهل نصف الفضاء الأيسر)، والجانب الأيسر قد يسبب خللًا في الأداء الحركي الموجّه.",
      clinicFr: "Une lésion droite peut causer une héminégligence (oubli de l'hémiespace gauche) ; une lésion gauche peut gêner les gestes dirigés."
    },
    {
      id: "temporal", color: "#a99bff", ar: "الفص الصدغي", fr: "Lobe temporal",
      descAr: "أسفل الشق الجانبي؛ يضم قشرة السمع والحُصين واللوزة وفهم اللغة (منطقة فيرنيكه).",
      descFr: "Sous le sillon latéral ; il abrite le cortex auditif, l'hippocampe, l'amygdale et la compréhension du langage (aire de Wernicke).",
      fnAr: ["السمع وفهم الكلام", "الذاكرة العرضية والدلالية عبر الحُصين", "التعرّف على الوجوه والأشياء"],
      fnFr: ["Audition et compréhension de la parole", "Mémoire épisodique et sémantique via l'hippocampe", "Reconnaissance des visages et des objets"],
      clinicAr: "الصدغي الأيسر مرتبط بفهم اللغة، والأيمن بالتعرّف على الوجوه والمكان؛ وهو الأكثر شيوعًا في صرع الفص الصدغي.",
      clinicFr: "Le temporal gauche sert au langage, le droit à la reconnaissance des visages et de l'espace ; c'est le siège le plus fréquent de l'épilepsie du lobe temporal."
    },
    {
      id: "occipital", color: "#c3a6ff", ar: "الفص القذالي", fr: "Lobe occipital",
      descAr: "أقصى خلف الدماغ؛ مقر القشرة البصرية الأولية والثانوية ومسارات الشكل واللون والحركة.",
      descFr: "À l'arrière du cerveau ; siège du cortex visuel primaire et secondaire et des voies de la forme, de la couleur et du mouvement.",
      fnAr: ["الرؤية: الشكل واللون والحركة", "التعرّف البصري على الأشياء والوجوه", "التخيّل البصري"],
      fnFr: ["Vision : forme, couleur et mouvement", "Reconnaissance visuelle des objets et des visages", "Imagerie mentale visuelle"],
      clinicAr: "إصابته تسبب فقدان أجزاء من المجال البصري المقابل (عمى نصفي) أو عمهًا بصريًا مع رؤية الشيء دون التعرف عليه.",
      clinicFr: "Sa lésion cause une perte du champ visuel opposé (hémianopsie) ou une agnosie visuelle : voir l'objet sans le reconnaître."
    },
    {
      id: "cerebellum", color: "#7ed6a5", ar: "المخيخ", fr: "Cervelet",
      descAr: "خلف جذع الدماغ وتحت الفصين القذالي والصدغي؛ يحتوي تلافيفًا دقيقة تنظم التوقيت والتناسق.",
      descFr: "Derrière le tronc cérébral, sous les lobes occipital et temporal ; ses replis fins règlent timing et coordination.",
      fnAr: ["التناسق والتوازن وتعلّم الحركة", "الذاكرة الإجرائية والمهارات التلقائية", "توقيت الحركة وبعض وظائف الانتباه واللغة"],
      fnFr: ["Coordination, équilibre et apprentissage moteur", "Mémoire procédurale et habiletés automatiques", "Timing du mouvement et certaines fonctions d'attention et de langage"],
      clinicAr: "إصابته تسبب رنحًا وعدم اتزان وخللًا في تعلّم المهارات الحركية الجديدة.",
      clinicFr: "Sa lésion cause ataxie, instabilité et difficulté à apprendre de nouvelles habiletés motrices."
    },
    {
      id: "brainstem", color: "#9fb3c8", ar: "جذع الدماغ", fr: "Tronc cérébral",
      descAr: "يتكوّن من الدماغ المتوسط والجسر والنخاع المستطيل، ويصل المخ بالحبل الشوكي ويضم نوى الأعصاب القحفية.",
      descFr: "Composé du mésencéphale, du pont et du bulbe, il relie le cerveau à la moelle et abrite les noyaux des nerfs crâniens.",
      fnAr: ["مراكز التنفس والقلب والأوعية", "اليقظة والنوم عبر الشبكة الصاعدة", "نقل الإشارات والنواقل (دوبامين، سيروتونين، نورأدرينالين)"],
      fnFr: ["Centres de la respiration, du cœur et des vaisseaux", "Éveil et sommeil via la formation réticulée ascendante", "Transmission de signaux et de neuromodulateurs (dopamine, sérotonine, noradrénaline)"],
      clinicAr: "يضم نوى الأعصاب القحفية من الثالث إلى الثاني عشر؛ إصاباته مهددة للحياة لأنها تعني بمراكز التنفس والدورة.",
      clinicFr: "Il abrite les noyaux des nerfs crâniens III à XII ; ses lésions menacent le pronostic vital car il commande la respiration et la circulation."
    },
    {
      id: "spinal", color: "#e8a87c", ar: "الحبل الشوكي", fr: "Moelle épinière",
      descAr: "أنبوب عصبي داخل العمود الفقري يمتد من قاعدة الجمجمة حتى الفقرة القطنية الأولى تقريبًا.",
      descFr: "Tube nerveux logé dans la colonne vertébrale, de la base du crâne jusqu'à la première vertèbre lombaire environ.",
      fnAr: ["نقل الإشارات الحسية صعودًا والحركية هبوطًا", "المعالجة الموضعية لبعض المنعكسات", "مركز المنعكسات النخاعية"],
      fnFr: ["Transport des signaux sensitifs ascendants et moteurs descendants", "Traitement local de certains réflexes", "Centre des réflexes médullaires"],
      clinicAr: "يعطي 31 زوجًا من الأعصاب الشوكية؛ إصابته تسبب فقدان الحس والحركة تحت مستوى الإصابة.",
      clinicFr: "Il donne 31 paires de nerfs spinaux ; une lésion cause perte de sensibilité et de motricité sous le niveau atteint."
    },
    {
      id: "peripheral", color: "#5fd6c6", ar: "الأعصاب الطرفية", fr: "Nerfs périphériques",
      descAr: "امتدادات الأعصاب الشوكية والقحفية خارج الدماغ والحبل الشوكي إلى العضلات والجلد والأعضاء.",
      descFr: "Prolongements des nerfs spinaux et crâniens hors du cerveau et de la moelle, vers les muscles, la peau et les organes.",
      fnAr: ["نقل الأوامر الحركية إلى العضلات", "إعادة الإحساس من الجلد والمفاصل والأعضاء", "المسار الأساسي للاستجابات الانعكاسية واللاإرادية"],
      fnFr: ["Transport des ordres moteurs vers les muscles", "Retour de la sensibilité depuis la peau, les articulations et les organes", "Voie principale des réflexes et des réponses involontaires"],
      clinicAr: "اعتلالها (مثل اعتلال السكري) يبدأ عادة في الأطراف البعيدة وينقص الإحساس فيها؛ والميلين في الألياف الطرفية يزيد سرعة التوصيل.",
      clinicFr: "Leur atteinte (neuropathie diabétique par exemple) débute souvent aux extrémités et réduit la sensibilité ; la myéline des fibres périphériques accroît la vitesse de conduction."
    }
  ];

  /* --------------------------------------------------------------------------
     بطاقات النسيج العصبي والأعصاب
     -------------------------------------------------------------------------- */
  const cranial = [
    { n: "I", ar: "الشمي", fr: "Olfactif", fnAr: "الشم", fnFr: "Olfaction" },
    { n: "II", ar: "البصري", fr: "Optique", fnAr: "الرؤية", fnFr: "Vision" },
    { n: "III", ar: "محرك العين", fr: "Oculomoteur", fnAr: "حركة العين ومعظم عضلاتها", fnFr: "Mouvement de l'œil et de la plupart de ses muscles" },
    { n: "IV", ar: "البكري", fr: "Trochléaire", fnAr: "تحريك العين للداخل وللأسفل", fnFr: "Rotation de l'œil vers le bas et l'intérieur" },
    { n: "V", ar: "ثلاثي التوائم", fr: "Trijumeau", fnAr: "الإحساس بالوجه ومضغ العضلات", fnFr: "Sensibilité du visage et mastication" },
    { n: "VI", ar: "المبعد", fr: "Abducens", fnAr: "إبعاد العين للخارج", fnFr: "Abduction de l'œil" },
    { n: "VII", ar: "الوجهي", fr: "Facial", fnAr: "تعابير الوجه والتذوّق الأمامي", fnFr: "Mimique faciale et goût antérieur" },
    { n: "VIII", ar: "الدهليزي القوقعي", fr: "Vestibulo-cochléaire", fnAr: "السمع والتوازن", fnFr: "Audition et équilibre" },
    { n: "IX", ar: "اللساني البلعومي", fr: "Glossopharyngien", fnAr: "التذوّق الخلفي والبلع", fnFr: "Goût postérieur et déglutition" },
    { n: "X", ar: "المبهم", fr: "Vague", fnAr: "أعضاء الصدر والبطن والبلع", fnFr: "Organes thoraciques et abdominaux, déglutition" },
    { n: "XI", ar: "الإضافي (الشوكي)", fr: "Accessoire", fnAr: "العضلتان القصية الترقوية والظهرية", fnFr: "Sterno-cléido-mastoïdien et trapèze" },
    { n: "XII", ar: "تحت اللساني", fr: "Hypoglosse", fnAr: "حركة اللسان", fnFr: "Mouvement de la langue" }
  ];

  const spinalSegs = [
    { ar: "8 أزواج عنقية (C1–C8)", fr: "8 paires cervicales (C1–C8)" },
    { ar: "12 زوجًا صدريًا (T1–T12)", fr: "12 paires thoraciques (T1–T12)" },
    { ar: "5 أزواج قطنية (L1–L5)", fr: "5 paires lombaires (L1–L5)" },
    { ar: "5 أزواج عجزية (S1–S5)", fr: "5 paires sacrées (S1–S5)" },
    { ar: "زوج واحد عصعصي (Co1)", fr: "1 paire coccygienne (Co1)" }
  ];

  const cells = [
    {
      id: "neuron", icon: "✦",
      ar: "العصبون (الخلية العصبية)", fr: "Le neurone",
      textAr: "وحدة بناء الجهاز العصبي: جسم خلوي يحوي النواة، وتشعّبات (زوائد شجرية) تستقبل الإشارات، ومحور عصبي ينقلها. لا تتصل العصبونات مباشرة بل عبر مشابك.",
      textFr: "Unité de base du système nerveux : un corps cellulaire avec noyau, des dendrites qui reçoivent les signaux et un axone qui les conduit. Les neurones ne se touchent pas : ils communiquent par des synapses.",
      bulletsAr: ["التشعّبات تستقبل المدخلات من عصبونات أخرى", "المحور العصبي ينقل كمون الفعل باتجاه واحد", "المشبك يحوّل الإشارة الكهربائية إلى كيميائية ثم كهربائية"],
      bulletsFr: ["Les dendrites reçoivent les entrées d'autres neurones", "L'axone conduit le potentiel d'action dans un seul sens", "La synapse convertit le signal électrique en chimique puis à nouveau électrique"]
    },
    {
      id: "myelin", icon: "◎",
      ar: "الميلين والخلايا الدبقية", fr: "La myéline et les cellules gliales",
      textAr: "الميلين غلاف دهني تنتجه الخلايا الدبقية القليلة التغصّن في الجهاز العصبي المركزي وخلايا شوان في الطرفي. يغلّف المحور ويترك فجوات هي عُقد رانفييه فيقفز الكمون بينها.",
      textFr: "La myéline est une gaine lipidique produite par les oligodendrocytes dans le SNC et les cellules de Schwann dans le SNP. Elle isole l'axone en laissant des interruptions, les nœuds de Ranvier, où le potentiel « saute ».",
      bulletsAr: ["التوصيل الملحي أسرع بعشرات المرات من الليف غير المُمَيَّلن", "إزالة الميلين (كما في التصلب المتعدد) تبطّئ التوصيل أو تقطعه", "الخلايا الدبقية تدعم العصبونات غذائيًا وتنظّم بيئتها"],
      bulletsFr: ["La conduction saltatoire est des dizaines de fois plus rapide que dans une fibre non myélinisée", "La démyélinisation (sclérose en plaques) ralentit ou interrompt la conduction", "Les cellules gliales nourrissent les neurones et régulent leur environnement"]
    },
    {
      id: "cranial", icon: "⌘",
      ar: "الأعصاب القحفية الاثنا عشر", fr: "Les douze nerfs crâniens",
      textAr: "تخرج من الدماغ وجذع الدماغ عبر الثقوب القحفية وتُرقَّم I–XII؛ بعضها حسي وبعضها حركي أو مختلط. القائمة الموجزة:",
      textFr: "Ils émergent du cerveau et du tronc cérébral par les foramens crâniens et sont numérotés I–XII ; sensitifs, moteurs ou mixtes. Liste synthétique :",
      nerves: true
    },
    {
      id: "spinal", icon: "⌁",
      ar: "الأعصاب الشوكية (31 زوجًا)", fr: "Les nerfs spinaux (31 paires)",
      textAr: "31 زوجًا تخرج من الحبل الشوكي عبر الثقوب بين الفقرات وتتوزع حسّيًا وحركيًا على الجذع والأطراف. الجذور الظهرية حسّية والبطنية حركية، ويلتقيان في العصب الشوكي المختلط.",
      textFr: "31 paires sortent de la moelle par les foramens intervertébraux et innervent le tronc et les membres (sensibilité et motricité). Les racines dorsales sont sensitives, les ventrales motrices ; elles se réunissent dans le nerf spinal mixte.",
      segs: true
    }
  ];

  function T(key) {
    const v = txt[key];
    if (!v) return key;
    return ZN.i18n ? ZN.i18n.t(v.ar, v.fr) : v.ar;
  }

  ZN.neuro = { txt: txt, T: T, stimuli: stimuli, transmitters: transmitters, parts: parts, cells: cells, cranial: cranial, spinalSegs: spinalSegs };
})();
