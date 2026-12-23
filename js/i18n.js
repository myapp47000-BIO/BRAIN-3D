/* ==========================================================================
   ذاكرة ونسيان — نواة تعدد اللغات (العربية / الفرنسية)
   تبديل لغة الواجهة، اتجاه الصفحة، الأرقام، وترجمة مناطق المخ والإصابات.
   الأقسام التراثية تبقى بمتنها العربي داخل حاوية rtl في الوضع الفرنسي.
   ========================================================================== */
window.ZN = window.ZN || {};
(function () {
  "use strict";

  const K_LANG = "zn.lang";
  const listeners = [];
  let lang = "ar";
  try { if (localStorage.getItem(K_LANG) === "fr") lang = "fr"; } catch (_) {}

  /* --------------------------------------------------------------------------
     ترجمة مناطق المخ (الاسم، الملخص، الوظائف، الذاكرة، الأمراض، الحقيقة)
     -------------------------------------------------------------------------- */
  const REGIONS_FR = {
    prefrontal: {
      name: "Cortex préfrontal",
      summary: "Chef des opérations exécutives : il oriente l'attention, maintient l'information en mémoire de travail, planifie les stratégies de rappel et en contrôle la validité.",
      functions: ["Mémoire de travail et contrôle exécutif", "Planification et résolution de problèmes", "Contrôle de la source du souvenir", "Inhibition des réponses automatiques"],
      memory: ["De travail", "Épisodique (stratégique)", "Sémantique (organisation)"],
      diseases: ["Démence fronto-temporale (DFT)", "Lésions du lobe frontal", "Dépression (brouillard cognitif)", "TDAH"],
      fact: "Sa lésion n'efface pas forcément le souvenir, mais prive de la capacité à organiser son rappel et à en évaluer la fiabilité."
    },
    hippocampus: {
      name: "Hippocampe",
      summary: "Porte d'entrée de la formation des nouveaux souvenirs épisodiques et de la liaison des éléments d'une expérience en un contexte unique ; siège des cartes spatiales et des cellules de lieu.",
      functions: ["Formation de nouveaux souvenirs épisodiques", "Consolidation et liaison au contexte", "Navigation spatiale", "Réactivation des souvenirs pendant le sommeil"],
      memory: ["Épisodique", "Spatiale", "Contextuelle"],
      diseases: ["Alzheimer (première atteinte)", "Amnésie globale transitoire", "Épilepsie du lobe temporal", "Manque d'oxygène"],
      fact: "Une lésion bilatérale provoque un déficit majeur de formation de nouveaux souvenirs, avec une relative préservation des souvenirs anciens et des habiletés."
    },
    entorhinal: {
      name: "Cortex entorhinal",
      summary: "Pont entre le cortex cérébral et l'hippocampe ; contient les cellules de grille qui construisent le sens de la position et de la distance.",
      functions: ["Entrée des informations vers l'hippocampe", "Cellules de grille spatiales", "Intégration du contexte spatio-temporel"],
      memory: ["Épisodique", "Spatiale"],
      diseases: ["Alzheimer (plaques et enchevêtrements précoces)", "Démence sémantique"],
      fact: "Dans l'Alzheimer, l'atteinte débute souvent dans le cortex entorhinal des années avant les symptômes."
    },
    amygdala: {
      name: "Amygdale",
      summary: "Centre de la charge émotionnelle des souvenirs, surtout la peur et la menace ; elle rend les événements marquants plus faciles à rappeler.",
      functions: ["Mémoire émotionnelle et peur conditionnée", "Modulation de l'encodage par l'émotion", "Évaluation de la menace", "Réponse au stress"],
      memory: ["Émotionnelle", "Implicite"],
      diseases: ["Trouble de stress post-traumatique", "Anxiété", "Lésion bilatérale (Klüver-Bucy)"],
      fact: "Son hyperactivation peut fixer puissamment le souvenir traumatique au détriment des détails et du contexte."
    },
    temporal: {
      name: "Lobe temporal",
      summary: "Patrie de la mémoire sémantique, du langage et de la reconnaissance des visages et des sons ; il abrite l'hippocampe et l'amygdale en profondeur.",
      functions: ["Mémoire sémantique", "Compréhension du langage et des mots", "Reconnaissance des objets et des visages", "Stockage audio-visuel"],
      memory: ["Sémantique", "Épisodique", "Auditive"],
      diseases: ["Démence sémantique", "Encéphalite herpétique", "Épilepsie du lobe temporal", "Tumeurs"],
      fact: "Une lésion bilatérale peut causer une agnosie : voir l'objet sans savoir ce qu'il est."
    },
    parietal: {
      name: "Lobe pariétal",
      summary: "Intègre les informations sensorielles et oriente l'attention spatiale ; contient des composantes visuo-spatiales de la mémoire de travail.",
      functions: ["Attention spatiale", "Intégration multisensorielle", "Mémoire de travail visuelle", "Perception du corps et de l'espace"],
      memory: ["De travail visuo-spatiale", "Procédurale"],
      diseases: ["Héminégligence", "Alzheimer (désorientation spatiale)", "Épilepsie"],
      fact: "Une atteinte du lobe pariétal droit peut faire ignorer au patient la moitié opposée de l'espace."
    },
    occipital: {
      name: "Cortex occipital",
      summary: "Centre du traitement visuel ; on y conserve les représentations d'images et de visages dont dépendent l'imagerie mentale et la mémoire.",
      functions: ["Traitement de la forme, de la couleur et du mouvement", "Imagerie mentale visuelle", "Reconnaissance des visages"],
      memory: ["Visuelle", "Sémantique"],
      diseases: ["Agnosie visuelle", "Alzheimer (recours à l'imagerie visuelle)", "Migraine visuelle"],
      fact: "Fermer les yeux n'arrête pas son activité : l'imagination utilise presque la même structure."
    },
    cerebellum: {
      name: "Cervelet",
      summary: "Apprend et retient les mouvements sous forme de procédures automatiques ; participe au timing des pensées, du langage et de l'attention.",
      functions: ["Mémoire procédurale", "Apprentissage moteur et timing", "Régulation de l'équilibre", "Contribution à l'attention et au langage"],
      memory: ["Procédurale", "Motrice"],
      diseases: ["Ataxie cérébelleuse", "Atrophie cérébelleuse", "Alzheimer (atteinte tardive)"],
      fact: "Un patient peut apprendre une nouvelle habileté tout en oubliant l'avoir apprise, tant les systèmes sont dissociés."
    },
    thalamus: {
      name: "Thalamus",
      summary: "Principale station de relais des informations sensorielles et motrices ; participe aux circuits de l'attention et de la mémoire.",
      functions: ["Relais des signaux sensoriels", "Régulation de l'attention et de l'éveil", "Liaison du cortex aux circuits sous-corticaux"],
      memory: ["Épisodique", "De travail"],
      diseases: ["Syndrome de Korsakoff (thalamus et corps mamillaires)", "Accident vasculaire thalamique", "Troubles métaboliques"],
      fact: "Sa lésion peut causer une amnésie sévère avec apprentissage implicite conservé."
    },
    basal: {
      name: "Ganglions de la base",
      summary: "Responsables de la formation des habitudes, du circuit de récompense et du choix des actions ; soutiennent la mémoire procédurale.",
      functions: ["Habitudes et apprentissage procédural", "Sélection du mouvement", "Récompense et motivation", "Régulation de l'humeur"],
      memory: ["Procédurale", "Habitudes"],
      diseases: ["Maladie de Parkinson", "Maladie de Huntington", "Démence à corps de Lewy", "AVC des ganglions de la base"],
      fact: "La maladie de Huntington les frappe tôt, rendant l'apprentissage de nouvelles habitudes difficile."
    },
    brainstem: {
      name: "Tronc cérébral",
      summary: "Régule l'éveil, le sommeil, la respiration et les cycles d'excitation ; abrite des noyaux comme le locus cœruleus, lié à l'attention et à la mémoire.",
      functions: ["Éveil et cycle du sommeil", "Contrôle respiratoire et cardiaque", "Transmission des signaux entre cerveau et moelle", "Sécrétion de noradrénaline"],
      memory: ["Régulation de l'encodage et de la consolidation par le sommeil et l'attention"],
      diseases: ["AVC du tronc cérébral", "Neuropathies", "Apnée du sommeil (effet indirect)"],
      fact: "L'intégrité du tronc cérébral conditionne l'éveil ; pas de mémoire sans éveil."
    }
  };

  /* --------------------------------------------------------------------------
     ترجمة محاكاة إصابات مناطق الذاكرة
     -------------------------------------------------------------------------- */
  const LESIONS_FR = {
    prefrontal: {
      title: "Dysfonctionnement du cortex préfrontal (bilatéral)",
      symptoms: [
        "Faiblesse de la mémoire de travail : oublier ce que l'on faisait il y a quelques instants (la raison d'entrer dans une pièce)",
        "Difficulté à planifier, à organiser les étapes et à décider",
        "Distraction facile et faible inhibition de l'impulsivité et des comportements inappropriés",
        "Trouble de l'ordre chronologique et du contrôle de la source du souvenir (confondre ce qui s'est passé et ce qui a été imaginé)",
        "Baisse de l'initiative ou changement de personnalité et d'humeur"
      ],
      affected: ["Mémoire de travail", "Planification et organisation", "Contrôle de la source", "Inhibition du comportement"],
      spared: "Les souvenirs anciens stables et les habiletés habituelles peuvent rester relativement intacts.",
      note: "Une lésion frontale n'efface pas forcément le souvenir : elle prive de la capacité à organiser son rappel et son usage."
    },
    hippocampus: {
      title: "Lésion de l'hippocampe (bilatérale)",
      symptoms: [
        "Incapacité à former de nouveaux souvenirs épisodiques (amnésie antérograde sévère)",
        "Oubli des événements survenus après la lésion, même en cas d'exposition répétée",
        "Difficulté à se rappeler où sont les choses et à naviguer dans des environnements nouveaux",
        "Conservation relative des souvenirs anciens lointains et des habiletés procédurales",
        "En cas de lésion unilatérale : déficit plus léger, verbal ou visuo-spatial selon le côté"
      ],
      affected: ["Formation des nouveaux souvenirs épisodiques", "Navigation spatiale", "Liaison des éléments de l'expérience à leur contexte"],
      spared: "La mémoire de travail de quelques secondes, les souvenirs anciens consolidés et les habiletés déjà apprises.",
      note: "Cas célèbre (H.M.) : une lésion bilatérale de l'hippocampe a préservé la mémoire de travail et les habiletés tout en empêchant d'enregistrer de nouveaux événements."
    },
    entorhinal: {
      title: "Lésion du cortex entorhinal",
      symptoms: [
        "Déficit précoce de l'encodage des informations nouvelles et de leur transfert vers l'hippocampe",
        "Difficulté à construire des cartes de l'espace et de l'orientation (dysfonctionnement des cellules de grille)",
        "Faiblesse du rappel du contexte des événements : où et quand ils ont eu lieu",
        "Difficulté à distinguer des situations semblables"
      ],
      affected: ["Entrée des informations vers l'hippocampe", "Perception de la position et de la distance", "Contexte spatio-temporel"],
      spared: "Les fonctions sensorielles et motrices directes ne sont pas touchées en elles-mêmes.",
      note: "Son atteinte précoce dans l'Alzheimer explique que le patient se perde dans des lieux familiers avant l'aggravation de l'amnésie."
    },
    amygdala: {
      title: "Lésion de l'amygdale",
      symptoms: [
        "Déficit d'acquisition de la peur conditionnée et d'attribution d'une charge émotionnelle aux événements",
        "Rappel plus faible des événements émotionnellement marquants par rapport à la normale",
        "Dans la rare lésion bilatérale (Klüver-Bucy) : calme inhabituel, absence de peur et tendance à explorer les objets par la bouche",
        "Difficulté à lire la menace dans les expressions du visage (surtout avec une lésion du lobe temporal)"
      ],
      affected: ["Mémoire émotionnelle", "Peur conditionnée", "Évaluation de la menace"],
      spared: "Les souvenirs sémantiques et épisodiques ordinaires peuvent se former, mais avec une charge émotionnelle moindre.",
      note: "Dans le trouble de stress post-traumatique, l'hyperactivité de l'amygdale participe à la fixation puissante du souvenir de danger au détriment des détails."
    },
    temporal: {
      title: "Lésion du lobe temporal (latéral/antérieur)",
      symptoms: [
        "Difficulté à comprendre la parole ou à trouver ses mots (surtout à gauche)",
        "Agnosie : voir l'objet sans savoir ce qu'il est, ou difficulté à reconnaître les visages (côté droit/inférieur)",
        "Faiblesse de la mémoire sémantique : perte du sens des choses et des concepts",
        "Dans l'épilepsie du lobe temporal : crises avec hallucinations olfactives ou gustatives ou sensation de déjà-vu"
      ],
      affected: ["Mémoire sémantique", "Langage et compréhension", "Reconnaissance des objets et des visages"],
      spared: "La mémoire procédurale et motrice est souvent préservée tant que la lésion ne s'étend pas.",
      note: "Les symptômes varient beaucoup selon le côté : le gauche pour le langage, le droit pour la reconnaissance des visages et de l'espace."
    },
    parietal: {
      title: "Lésion du lobe pariétal",
      symptoms: [
        "Héminégligence : ignorance de la moitié opposée de l'espace (souvent la gauche lors d'une lésion droite)",
        "Faiblesse de l'orientation de l'attention spatiale et de l'attention conjointe",
        "Faiblesse de la mémoire de travail visuo-spatiale : oubli de l'emplacement des objets",
        "Trouble de la perception du corps et des orientations (surtout à droite)"
      ],
      affected: ["Attention spatiale", "Mémoire de travail visuo-spatiale", "Perception du corps et de l'espace"],
      spared: "Le langage et la mémoire verbale peuvent rester relativement intacts.",
      note: "La lésion droite produit plus souvent une héminégligence ; la lésion gauche peut causer un trouble de l'exécution motrice dirigée."
    },
    occipital: {
      title: "Lésion du cortex occipital",
      symptoms: [
        "Perte ou trouble du champ visuel opposé (hémianopsie ou quadrantanopsie)",
        "Agnosie visuelle : voir les objets sans pouvoir les reconnaître",
        "Faiblesse de l'imagerie mentale et du rappel des détails des images et des visages",
        "Hallucinations visuelles simples en cas de lésion du cortex visuel primaire"
      ],
      affected: ["Traitement visuel", "Imagerie mentale visuelle", "Reconnaissance visuelle des visages"],
      spared: "La mémoire verbale et émotionnelle n'est pas directement touchée.",
      note: "Le patient peut conserver le souvenir du « sens » de ce qu'il a vu sans ses détails visuels."
    },
    cerebellum: {
      title: "Lésion du cervelet",
      symptoms: [
        "Difficulté à apprendre et à retenir de nouvelles habiletés motrices (mémoire procédurale)",
        "Ataxie : instabilité, démarche titubante et tremblement d'intention à l'approche du but",
        "Trouble du timing du mouvement et de la parole (parole scandée)",
        "Faiblesse du timing de l'attention et du langage sans perte des souvenirs épisodiques"
      ],
      affected: ["Mémoire procédurale", "Apprentissage moteur et timing", "Équilibre"],
      spared: "Les souvenirs épisodiques et sémantiques restent intacts ; le patient peut apprendre l'habileté sans se rappeler l'avoir apprise.",
      note: "Le cervelet ne stocke pas « ce qui s'est passé » mais « comment faire » ; d'où la dissociation entre mémoire procédurale et épisodique."
    },
    thalamus: {
      title: "Lésion du thalamus (noyaux antérieurs/dorsomédians)",
      symptoms: [
        "Amnésie antérograde sévère avec confabulation spontanée (comme dans le syndrome de Korsakoff)",
        "Faiblesse du rappel des événements récents avec faible conscience du trouble",
        "Trouble de l'attention, de l'éveil et du sommeil",
        "Selon le noyau : troubles sensoriels, moteurs ou légers troubles du langage"
      ],
      affected: ["Relais des informations vers le cortex", "Mémoire récente", "Attention et éveil"],
      spared: "L'apprentissage implicite peut rester possible en l'absence de rappel conscient.",
      note: "Le thalamus est un pont entre les circuits de l'hippocampe et le cortex ; couper ce pont produit une amnésie antérograde semblable à une lésion hippocampique."
    },
    basal: {
      title: "Lésion des ganglions de la base",
      symptoms: [
        "Difficulté à former des habitudes et à apprendre de nouvelles habiletés procédurales",
        "Lenteur d'initiation du mouvement ou tremblement de repos (selon la lésion)",
        "Faiblesse du choix de l'action et de l'inhibition des habitudes inappropriées",
        "Modifications de la motivation et de la récompense (surtout en cas de lésion du striatum)"
      ],
      affected: ["Habitudes et apprentissage procédural", "Sélection du mouvement", "Récompense et motivation"],
      spared: "Les souvenirs épisodiques et sémantiques ne sont pas directement touchés.",
      note: "Dans la maladie de Parkinson, l'atteinte débute dans les ganglions de la base, rendant l'apprentissage des mouvements automatiques plus difficile."
    },
    brainstem: {
      title: "Lésion du tronc cérébral",
      symptoms: [
        "Trouble de l'éveil et du sommeil (coma, hypersomnie ou insomnie selon le site)",
        "Troubles de la respiration, du pouls et de la tension artérielle",
        "Faiblesse de la transmission des signaux sensoriels et moteurs entre le cerveau et la moelle épinière",
        "Faiblesse de l'attention et de la formation des souvenirs par dysfonctionnement des noyaux noradrénergiques et cholinergiques"
      ],
      affected: ["Éveil et cycle du sommeil", "Fonctions vitales", "Transmission des signaux"],
      spared: "Les souvenirs peuvent se former mais sont difficiles à rappeler en cas de trouble de l'éveil ; « pas de mémoire sans éveil ».",
      note: "Les lésions du tronc cérébral engagent le pronostic vital car il abrite les centres de la respiration et de la régulation cardiovasculaire."
    }
  };

  /* --------------------------------------------------------------------------
     نصوص الواجهة الفرنسية (القشرة، الرئيسية، المخ، المشاركة، التقدّم)
     -------------------------------------------------------------------------- */
  const fr = {
    titleHome: "Mémoire et oubli — entre médecine et philosophie",
    titleSuffix: "Mémoire et oubli",
    metaDesc: "Application interactive et méthodique sur la mémoire et l'oubli : concepts et théories, modèle anatomique 3D réaliste du cerveau avec simulation de lésions, anatomie du cerveau et des nerfs, simulation des sens, de l'influx nerveux et des neurotransmetteurs, maladies, diagnostic et traitement, mémoire de l'enfant et tests interactifs.",
    disclaimer: "Cette application est un contenu éducatif et culturel : elle ne fournit ni diagnostic ni prescription. Si vous remarquez un oubli nouveau ou qui s'aggrave et gêne votre vie, ou l'un des signes d'alerte, la consultation médicale est la première étape. Ne commencez ni n'arrêtez aucun médicament sans l'avis d'un professionnel.",
    stats: [
      { value: "55 millions", label: "personnes vivent avec une démence dans le monde (estimations de l'OMS)" },
      { value: "60–70 %", label: "des cas de démence sont attribués à la maladie d'Alzheimer" },
      { value: "45 %", label: "du risque de démence pourraient être modifiables via le mode de vie (estimations 2024)" },
      { value: "7–9 heures", label: "de sommeil nocturne recommandées chez l'adulte, essentielles à la consolidation" }
    ],
    sections: {
      home: "Accueil",
      concepts: "Concepts",
      theories: "Théories",
      brain: "Cerveau 3D",
      anatomy: "Anatomie du cerveau et des nerfs",
      diseases: "Maladies de la mémoire",
      forgetting: "Oubli et symptômes",
      clinic: "Diagnostic et traitement",
      kids: "Mémoire de l'enfant",
      boost: "Stimuler la mémoire",
      tests: "Tests de mémoire",
      method: "Méthode et sources"
    },
    progress: {
      start: "Commencez par les concepts",
      allDone: "Vous avez terminé tout le parcours — refaites les tests pour consolider vos acquis",
      done: (done, total) => `Vous avez parcouru ${done} section${done > 1 ? "s" : ""} sur ${total}`,
      pct: (n) => n + " %"
    },
    lang: {
      toFr: "Passer au français",
      toAr: "Passer à l'arabe",
      switchedFr: "Langue de l'interface : français.",
      switchedAr: "لغة الواجهة: العربية."
    },
    install: {
      text: "Installer l'application",
      accepted: "Application installée — retrouvez-la sur votre écran d'accueil.",
      dismissed: "Installation annulée. Vous pouvez réessayer depuis le menu du navigateur.",
      installed: "L'application est maintenant installée."
    },
    share: {
      openTitle: "Partager l'application",
      openAria: "Partager l'application",
      title: "Partager l'application",
      lead: "Envoyez le lien de l'application à un ami ou à un collègue.",
      urlLabel: "Lien de l'application",
      copy: "Copier le lien",
      copied: "Lien de l'application copié.",
      copyFail: "Copiez le lien manuellement depuis le champ ci-dessus.",
      system: "Partager via le système",
      close: "Fermer",
      cardTitle: "Mémoire et oubli — entre médecine et philosophie",
      cardText: "Découvrez « Mémoire et oubli » : une application interactive sur la mémoire, le cerveau et les nerfs.",
      whatsapp: "WhatsApp",
      telegram: "Telegram",
      email: "E-mail",
      x: "X (Twitter)"
    },
    legacy: {
      note: "Cette section est actuellement disponible en arabe uniquement. Le contenu ci-dessous est affiché dans sa langue d'origine (de droite à gauche)."
    }
  };

  /* ---------- كائن الترجمة المساعد ---------- */
  const regionCacheAr = {};
  function region(id) {
    const base = (ZN.data && ZN.data.regions || []).find(r => r.id === id);
    if (!base) return null;
    if (lang !== "fr") return base;
    const t = REGIONS_FR[id];
    return t ? Object.assign({}, base, t, { en: t.name }) : base;
  }
  function lesion(id) {
    const base = (ZN.data && ZN.data.regionLesions || {})[id];
    if (!base) return null;
    if (lang !== "fr") return base;
    const t = LESIONS_FR[id];
    return t ? Object.assign({}, base, t) : base;
  }

  const I = {
    get lang() { return lang; },
    get isFr() { return lang === "fr"; },
    fr: fr,
    t(ar, frText) { return lang === "fr" && frText != null ? frText : ar; },
    num(n) { return lang === "fr" ? String(n) : String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[+d]); },
    pct(n) { return lang === "fr" ? I.num(n) + " %" : I.num(n) + "٪"; },
    region: region,
    lesion: lesion,
    sectionName(id) { return lang === "fr" ? (fr.sections[id] || id) : (I.sectionsAr[id] || id); },
    sectionsAr: {},
    onChange(fn) { if (typeof fn === "function") listeners.push(fn); },
    setLang(next) {
      next = next === "fr" ? "fr" : "ar";
      if (next === lang) return;
      lang = next;
      try { localStorage.setItem(K_LANG, lang); } catch (_) {}
      I.applyStatic();
      listeners.forEach(fn => { try { fn(lang); } catch (_) {} });
    },
    toggle() { I.setLang(lang === "fr" ? "ar" : "fr"); },
    applyStatic() {
      const isFr = lang === "fr";
      document.documentElement.lang = isFr ? "fr" : "ar";
      document.documentElement.dir = isFr ? "ltr" : "rtl";
      document.querySelectorAll("[data-fr]").forEach(el => {
        if (!el.hasAttribute("data-ar")) el.setAttribute("data-ar", el.textContent);
        el.textContent = isFr ? el.getAttribute("data-fr") : el.getAttribute("data-ar");
      });
      document.querySelectorAll("[data-fr-html]").forEach(el => {
        if (!el.hasAttribute("data-ar-html")) el.setAttribute("data-ar-html", el.innerHTML);
        el.innerHTML = isFr ? el.getAttribute("data-fr-html") : el.getAttribute("data-ar-html");
      });
      [["data-fr-aria", "aria-label"], ["data-fr-title", "title"], ["data-fr-ph", "placeholder"]].forEach(([attr, name]) => {
        document.querySelectorAll("[" + attr + "]").forEach(el => {
          const key = "ar" + name.replace(/-/g, "");
          if (!el.dataset[key]) el.dataset[key] = el.getAttribute(name) || "";
          el.setAttribute(name, isFr ? el.getAttribute(attr) : el.dataset[key]);
        });
      });
      const meta = document.querySelector('meta[name="description"]');
      if (meta) {
        if (!meta.dataset.arContent) meta.dataset.arContent = meta.getAttribute("content") || "";
        meta.setAttribute("content", isFr ? fr.metaDesc : meta.dataset.arContent);
      }
      const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (appleTitle) {
        if (!appleTitle.dataset.arContent) appleTitle.dataset.arContent = appleTitle.getAttribute("content") || "";
        appleTitle.setAttribute("content", isFr ? "Mémoire et oubli" : appleTitle.dataset.arContent);
      }
    }
  };

  ZN.i18n = I;
  // تطبيق اللغة المحفوظة فورًا (السكربتات defer، لذا الصفحة جاهزة)
  I.applyStatic();
})();
