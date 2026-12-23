/* ==========================================================================
   ذاكرة ونسيان — محرّك المخ التشريحي ثلاثي الأبعاد (Canvas 2D خالص، بلا مكتبات)
   --------------------------------------------------------------------------
   نموذج سطحِي واقعي بإضاءة ولمعان: قشرة وردية-بيضاء بتلافيف عميقة،
   مخيخ أحمر وردي، جذع دماغ بيج، ونوى عميقة متوهجة: الحُصين، القشرة الأنفية
   الداخلية، اللوزة، المهاد، العقد القاعدية.
   يُبرز المنطقة المختارة، ويحاكي إصابة أي منطقة (آفة) بتغيّر لونها ونبضها
   وإشارات تنبيه، مع بقاء بيانات الأعراض في طبقة التطبيق.
   ========================================================================== */
(function () {
  "use strict";

  const TAU = Math.PI * 2;
  // ميلان النموذج ليظهر بمنظر جانبي شبه واقعي عند زاوية العرض الافتراضية
  const MODEL_TILT = -0.78;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  ZN.data = ZN.data || {};
  const REGIONS = (ZN.data.regions || []).slice();

  /* ---------- PRNG حتمي ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }
  function rgba(rgb, a) {
    return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + a.toFixed(3) + ")";
  }

  /* ---------- اللوحة الرقمية للألوان (فهارس ثابتة) ---------- */
  const NREG = REGIONS.length;
  const PAL = NREG + 1;                 // 0 = قشرة محايدة (ذاكرة/ترميز عام)، 1..NREG = المناطق
  const CODE_EDGE0 = PAL;
  const CODE_LES_FILL = 2 * PAL;
  const CODE_LES_EDGE = 2 * PAL + 1;
  const CODE_WHITE = 2 * PAL + 2;
  const NCODE = 2 * PAL + 3;
  const ALPHA_STEPS = 64;

  const REGION_INDEX = {};              // id → فهرس اللوحة (1..NREG)
  REGIONS.forEach((r, i) => { REGION_INDEX[r.id] = i + 1; });

  const REGION_BY_ID = {};
  REGIONS.forEach((r, i) => {
    REGION_BY_ID[r.id] = {
      r, index: i + 1, pal: i + 1, rgb: hexToRgb(r.color),
      pos: r.pos || [0, 0, 0], deep: !!r.deep
    };
  });
  // النوى العميقة التي تُرسم كنوى متوهجة (جذع الدماغ له شبكة سطحية خاصة)
  const CORE_PALS = {};
  ["hippocampus", "entorhinal", "amygdala", "thalamus", "basal"].forEach(id => {
    if (REGION_INDEX[id]) CORE_PALS[REGION_INDEX[id]] = true;
  });

  const NEUTRAL_RGB = [102, 176, 214];
  const LESION_RGB = { dark: [255, 99, 99], light: [190, 46, 46] };
  const WHITE_RGB = { dark: [214, 242, 255], light: [22, 86, 106] };
  const LIGHT_DIM = 0.60;

  const CODE_RGB = { dark: [], light: [] };
  (function buildPalette() {
    const d = CODE_RGB.dark, l = CODE_RGB.light;
    d[0] = NEUTRAL_RGB.slice();
    l[0] = NEUTRAL_RGB.map(v => Math.round(v * LIGHT_DIM));
    for (let i = 0; i < NREG; i++) {
      const c = hexToRgb(REGIONS[i].color);
      d[i + 1] = c;
      l[i + 1] = c.map(v => Math.round(v * LIGHT_DIM));
    }
    for (let p = 0; p < PAL; p++) {
      d[CODE_EDGE0 + p] = mixRgb(d[p], [255, 255, 255], 0.45);
      l[CODE_EDGE0 + p] = l[p].map(v => Math.round(v * 0.52));
    }
    d[CODE_LES_FILL] = LESION_RGB.dark.slice();
    l[CODE_LES_FILL] = LESION_RGB.light.slice();
    d[CODE_LES_EDGE] = [255, 198, 188];
    l[CODE_LES_EDGE] = [118, 20, 20];
    d[CODE_WHITE] = WHITE_RGB.dark.slice();
    l[CODE_WHITE] = WHITE_RGB.light.slice();
  })();

  const strCache = { dark: new Array(NCODE * ALPHA_STEPS), light: new Array(NCODE * ALPHA_STEPS) };
  function colStr(code, alpha, light) {
    let level = Math.round(alpha * (ALPHA_STEPS - 1));
    if (level <= 0) return "";
    if (level > ALPHA_STEPS - 1) level = ALPHA_STEPS - 1;
    const tbl = light ? strCache.light : strCache.dark;
    const idx = code * ALPHA_STEPS + level;
    let s = tbl[idx];
    if (!s) {
      const c = CODE_RGB[light ? "light" : "dark"][code];
      s = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (level / (ALPHA_STEPS - 1)).toFixed(3) + ")";
      tbl[idx] = s;
    }
    return s;
  }

  /* --------------------------------------------------------------------------
     خامات واقعية للمخ + جدول تظليل مسبق (تدرّج منتشر + لمعة بيضاء)
     الفهارس: 0 قشرة، 1 مخيخ، 2 جذع، 3 إصابة، 4-6 نسخ باهتة، 7-12 مناطق مختارة
     -------------------------------------------------------------------------- */
  const MAT_COUNT = 13;
  const MAT_LESION = 3;
  const SEL_IDS = ["prefrontal", "temporal", "parietal", "occipital", "cerebellum", "brainstem"];
  const SEL_MAT_BY_PAL = {};
  SEL_IDS.forEach((id, k) => { if (REGION_INDEX[id]) SEL_MAT_BY_PAL[REGION_INDEX[id]] = 7 + k; });
  const BASE_MAT_BY_PAL = {};
  if (REGION_INDEX.cerebellum) BASE_MAT_BY_PAL[REGION_INDEX.cerebellum] = 1;
  if (REGION_INDEX.brainstem) BASE_MAT_BY_PAL[REGION_INDEX.brainstem] = 2;

  const SHADE_LUT = { dark: [], light: [] };
  const MAT_SPEC = { dark: [], light: [] };
  const MAT_DEFS_BY_THEME = { dark: [], light: [] };
  const LIGHT_CFG = {
    dark: { amb: 0.26, dif: 0.82, rim: 0.07, gamma: 0.80 },
    light: { amb: 0.32, dif: 0.72, rim: 0.05, gamma: 0.78 }
  };
  const SPEC_MAX = 0.85;

  const MATERIAL_DEFS = {
    dark: {
      cortex:     { base: [247, 230, 238], shadow: [72, 45, 72], specAmt: 0.92, specPow: 30 },
      cerebellum: { base: [200, 120, 124], shadow: [80, 33, 44], specAmt: 0.64, specPow: 22 },
      stem:       { base: [214, 190, 168], shadow: [80, 62, 56], specAmt: 0.46, specPow: 18 },
      lesion:     { base: [235, 58, 58],   shadow: [94, 10, 20], specAmt: 0.68, specPow: 22 }
    },
    light: {
      cortex:     { base: [245, 222, 233], shadow: [108, 78, 102], specAmt: 0.70, specPow: 24 },
      cerebellum: { base: [199, 116, 120], shadow: [98, 44, 54], specAmt: 0.54, specPow: 22 },
      stem:       { base: [214, 189, 168], shadow: [98, 74, 66], specAmt: 0.40, specPow: 18 },
      lesion:     { base: [220, 44, 44],   shadow: [104, 14, 22], specAmt: 0.54, specPow: 22 }
    }
  };

  (function buildShadeLut() {
    const defs = MATERIAL_DEFS;
    function dimOf(m) {
      return {
        base: mixRgb(m.base, [84, 82, 102], 0.46),
        shadow: mixRgb(m.shadow, [34, 30, 44], 0.55),
        specAmt: m.specAmt * 0.50,
        specPow: m.specPow
      };
    }
    for (const th of ["dark", "light"]) {
      const d = defs[th];
      const mats = new Array(MAT_COUNT);
      mats[0] = d.cortex; mats[1] = d.cerebellum; mats[2] = d.stem; mats[3] = d.lesion;
      mats[4] = dimOf(mats[0]); mats[5] = dimOf(mats[1]); mats[6] = dimOf(mats[2]);
      SEL_IDS.forEach((id, k) => {
        const reg = REGION_BY_ID[id];
        if (!reg) { mats[7 + k] = mats[0]; return; }
        const natural = id === "cerebellum" ? mats[1] : (id === "brainstem" ? mats[2] : mats[0]);
        const tint = reg.rgb;
        const base = mixRgb(tint, [255, 255, 255], 0.12);
        mats[7 + k] = {
          base: base,
          shadow: mixRgb(natural.shadow, tint.map(v => Math.round(v * 0.30)), 0.60),
          specAmt: Math.min(0.95, natural.specAmt + 0.05),
          specPow: natural.specPow
        };
      });
      MAT_DEFS_BY_THEME[th] = mats.map(m => ({
        base: m.base.slice(), shadow: m.shadow.slice(), specAmt: m.specAmt, specPow: m.specPow
      }));
      for (let m = 0; m < MAT_COUNT; m++) {
        const mat = mats[m] || mats[0];
        const lut = new Array(64 * 8);
        MAT_SPEC[th][m] = { pow: mat.specPow, amt: mat.specAmt };
        for (let di = 0; di < 64; di++) {
          const t = di / 63;
          const rr = mat.shadow[0] + (mat.base[0] - mat.shadow[0]) * t;
          const gg = mat.shadow[1] + (mat.base[1] - mat.shadow[1]) * t;
          const bb = mat.shadow[2] + (mat.base[2] - mat.shadow[2]) * t;
          for (let si = 0; si < 8; si++) {
            const sp = (si / 7) * SPEC_MAX;
            const r = Math.min(255, Math.round(rr + (255 - rr) * sp));
            const g = Math.min(255, Math.round(gg + (248 - gg) * sp));
            const b = Math.min(255, Math.round(bb + (253 - bb) * sp));
            lut[di * 8 + si] = "rgb(" + r + "," + g + "," + b + ")";
          }
        }
        SHADE_LUT[th][m] = lut;
      }
    }
  })();

  /* ==========================================================================
     بناء النموذج الهندسي (شبكة رباعيات + نوى عميقة)
     الإحداثيات: x يمين/يسار، y أعلى/أسفل، z أمام/خلف
     ========================================================================== */
  const modelCache = new Map();

  /* نقطة على سطح نصف الكرة المخية: (dx,dy,dz) اتجاه على الكرة الواحدة */
  function hemiPoint(dx, dy, dz, side) {
    /* تلافيف (gyri) عميقة ومتعرّجة: مجال ملتوٍ من عدة موجات جيبية
       تنتج فصوصًا مستديرة تفصل بينها شقوق ضيقة داكنة (sulci). */
    const sd = side * 0.24;
    const wx = dx + 0.38 * Math.sin(3.4 * dy + 2.9 * dz + 0.6 + sd)
                  + 0.11 * Math.sin(6.2 * dy - 4.9 * dz + 1.2);
    const wy = dy + 0.38 * Math.sin(3.2 * dz - 3.0 * dx + 1.6 - sd * 0.4)
                  + 0.10 * Math.sin(6.0 * dz + 5.1 * dx + 0.3);
    const wz = dz + 0.34 * Math.sin(3.0 * dx + 3.1 * dy + 2.4 + sd * 0.6);
    const ga = Math.sin(8.8 * wx + 1.3 * Math.sin(3.6 * wy + 2.7 * wz));
    const gb = Math.sin(8.4 * wy + 1.3 * Math.sin(3.4 * wz + 2.7 * wx + 1.0));
    const gc = Math.sin(8.0 * wz + 1.2 * Math.sin(3.2 * wx + 2.7 * wy + 2.0));
    const fold = Math.tanh(2.1 * (0.58 * ga + 0.42 * gb + 0.28 * gc));
    const g = 1 + 0.070 * fold;
    let x = side * (0.055 + 0.505 * Math.abs(dx) * g);
    let y = 0.12 + (dy >= 0 ? 0.60 : 0.55) * dy * g;
    let z = 0.02 + 0.90 * dz * g;

    // الفص الصدغي: بروز وحشي وامتداد أمامي-سفلي
    const tY = 1 - smooth(-0.22, 0.10, y);
    const tZ = smooth(-0.44, -0.14, z) * (1 - smooth(0.42, 0.64, z));
    const tLat = smooth(0.10, 0.46, Math.abs(dx));
    const tmp = tY * tZ;
    x += side * 0.096 * tmp * tLat;
    y -= 0.060 * tmp * (0.35 + 0.65 * tLat);
    z += 0.050 * tmp * (0.35 + 0.65 * tLat);

    // تضييق القطب القذالي
    if (z < -0.48) {
      const k = (-0.48 - z) / 0.47;
      x *= 1 - 0.24 * k;
      y += 0.035 * k;
    }
    // ميل القطب الجبهي إلى الأسفل
    if (z > 0.40) y -= 0.075 * ((z - 0.40) / 0.55);

    // شقوق السطح الوحشي: الشق الجانبي (سيلفيوس) والشق المركزي
    const latW = smooth(0.20, 0.56, Math.abs(dx));
    if (latW > 0.001) {
      const tz = clamp((0.36 - z) / 0.74, 0, 1);
      const ySyl = -0.185 + 0.165 * tz;
      const wSyl = smooth(-0.46, -0.28, z) * (1 - smooth(0.30, 0.48, z));
      const dSyl = (y - ySyl) / 0.046;
      let cut = 0.052 * wSyl * Math.exp(-dSyl * dSyl);
      const yC = clamp((0.70 - y) / 0.70, 0, 1);
      const zC = -0.12 + 0.16 * yC;
      const wCen = smooth(0.02, 0.18, y) * (1 - smooth(0.74, 0.84, y));
      const dCen = (z - zC) / 0.040;
      cut += 0.036 * wCen * Math.exp(-dCen * dCen);
      x -= side * latW * cut;
    }
    return [x, y, z, 0.5 + 0.5 * fold];
  }

  /* تصنيف المنطقة حسب موضع مركز الرباعية */
  function hemiRegion(x, y, z) {
    if (z > 0.44 && y > -0.05) return "prefrontal";
    if (y < -0.075 && z > -0.50 && z < 0.46) return "temporal";
    if (z < -0.60) return "occipital";
    if (y > 0.27 && z <= 0.44) return "parietal";
    return null;
  }

  function buildModel(detail) {
    const key = detail.toFixed(2);
    const cached = modelCache.get(key);
    if (cached) return cached;

    const rand = mulberry32(20260412);
    const verts = [];   // x,y,z مسطحة
    const vao = [];     // إظلام الشقوق (0..1)
    const qIdx = [];    // 4 فهارس رؤوس لكل رباعية
    const qPal = [];    // فهرس اللوحة
    const qNrm = [];    // nx,ny,nz (فضاء النموذج)
    const qCen = [];    // cx,cy,cz (فضاء النموذج)

    function addV(x, y, z, ao) {
      verts.push(x, y, z);
      vao.push(ao === undefined ? 0.88 : ao);
      return verts.length / 3 - 1;
    }

    function addQuad(i0, i1, i2, i3, pal, rx, ry, rz) {
      const x0 = verts[i0 * 3], y0 = verts[i0 * 3 + 1], z0 = verts[i0 * 3 + 2];
      const x1 = verts[i1 * 3], y1 = verts[i1 * 3 + 1], z1 = verts[i1 * 3 + 2];
      const x2 = verts[i2 * 3], y2 = verts[i2 * 3 + 1], z2 = verts[i2 * 3 + 2];
      const x3 = verts[i3 * 3], y3 = verts[i3 * 3 + 1], z3 = verts[i3 * 3 + 2];
      const cx = (x0 + x1 + x2 + x3) * 0.25;
      const cy = (y0 + y1 + y2 + y3) * 0.25;
      const cz = (z0 + z1 + z2 + z3) * 0.25;
      const ax = x2 - x0, ay = y2 - y0, az = z2 - z0;
      const bx = x3 - x1, by = y3 - y1, bz = z3 - z1;
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      if ((cx - rx) * nx + (cy - ry) * ny + (cz - rz) * nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      qIdx.push(i0, i1, i2, i3);
      qPal.push(pal);
      qNrm.push(nx, ny, nz);
      qCen.push(cx, cy, cz);
    }

    const scale = Math.pow(detail, 0.75);

    /* --- نصفا الكرة المخية --- */
    const hLat = Math.max(22, Math.round(56 * scale));
    const hLon = Math.max(34, Math.round(100 * scale));
    for (const side of [-1, 1]) {
      const base = verts.length / 3;
      for (let i = 0; i <= hLat; i++) {
        const lat = (-0.5 + i / hLat) * Math.PI;
        const cl = Math.cos(lat), sl = Math.sin(lat);
        for (let j = 0; j < hLon; j++) {
          const lon = (j / hLon) * TAU;
          const p = hemiPoint(cl * Math.sin(lon), sl, cl * Math.cos(lon), side);
          addV(p[0], p[1], p[2], p[3]);
        }
      }
      /* تنعيم خفيف للقشرة: يحوّل التلافيف إلى نتوءات مستديرة ملساء */
      {
        const cnt = (hLat + 1) * hLon;
        let src = new Float32Array(cnt * 3);
        for (let k = 0; k < cnt * 3; k++) src[k] = verts[base * 3 + k];
        let dst = new Float32Array(cnt * 3);
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 1; i < hLat; i++) {
            for (let j = 0; j < hLon; j++) {
              const jm = (j + hLon - 1) % hLon, jp = (j + 1) % hLon;
              const o = (i * hLon + j) * 3;
              const oA = ((i - 1) * hLon + j) * 3, oB = ((i + 1) * hLon + j) * 3;
              const oL = (i * hLon + jm) * 3, oR = (i * hLon + jp) * 3;
              for (let c = 0; c < 3; c++) {
                const avg = (src[oA + c] + src[oB + c] + src[oL + c] + src[oR + c]) * 0.25;
                dst[o + c] = src[o + c] * 0.42 + avg * 0.58;
              }
            }
          }
          for (let j = 0; j < hLon; j++) {
            for (let c = 0; c < 3; c++) {
              dst[(0 * hLon + j) * 3 + c] = src[(0 * hLon + j) * 3 + c];
              dst[(hLat * hLon + j) * 3 + c] = src[(hLat * hLon + j) * 3 + c];
            }
          }
          const tmpArr = src; src = dst; dst = tmpArr;
        }
        for (let k = 0; k < cnt * 3; k++) verts[base * 3 + k] = src[k];
      }

      const refX = side * 0.30, refY = 0.08, refZ = 0.0;
      for (let i = 0; i < hLat; i++) {
        for (let j = 0; j < hLon; j++) {
          const j2 = (j + 1) % hLon;
          const i0 = base + i * hLon + j;
          const i1 = base + i * hLon + j2;
          const i2 = base + (i + 1) * hLon + j2;
          const i3 = base + (i + 1) * hLon + j;
          const mx = (verts[i0 * 3] + verts[i1 * 3] + verts[i2 * 3] + verts[i3 * 3]) * 0.25;
          const my = (verts[i0 * 3 + 1] + verts[i1 * 3 + 1] + verts[i2 * 3 + 1] + verts[i3 * 3 + 1]) * 0.25;
          const mz = (verts[i0 * 3 + 2] + verts[i1 * 3 + 2] + verts[i2 * 3 + 2] + verts[i3 * 3 + 2]) * 0.25;
          const reg = hemiRegion(mx, my, mz);
          addQuad(i0, i1, i2, i3, reg ? REGION_INDEX[reg] : 0, refX, refY, refZ);
        }
      }
    }

    /* --- المخيخ (فصان بشرائط folia) --- */
    const cLat = Math.max(12, Math.round(24 * scale));
    const cLon = Math.max(18, Math.round(40 * scale));
    {
      const base = verts.length / 3;
      for (let i = 0; i <= cLat; i++) {
        const lat = (-0.5 + i / cLat) * Math.PI;
        const cl = Math.cos(lat), sl = Math.sin(lat);
        const folia = 1 + 0.016 * ((i & 1) ? -1 : 1);
        const foliaAo = (i & 1) ? 0.62 : 0.94;
        for (let j = 0; j < cLon; j++) {
          const lon = (j / cLon) * TAU;
          const dx = cl * Math.cos(lon), dz = cl * Math.sin(lon);
          const pinch = 1 - 0.24 * Math.exp(-(dx * dx) / 0.045);
          addV(dx * 0.56, -0.505 + sl * 0.29 * folia * pinch, -0.705 + dz * 0.36 * folia * pinch, foliaAo);
        }
      }
      const cbPal = REGION_INDEX.cerebellum || 0;
      for (let i = 0; i < cLat; i++) {
        for (let j = 0; j < cLon; j++) {
          const j2 = (j + 1) % cLon;
          addQuad(base + i * cLon + j, base + i * cLon + j2, base + (i + 1) * cLon + j2, base + (i + 1) * cLon + j, cbPal, 0, -0.505, -0.705);
        }
      }
    }

    /* --- جذع الدماغ (أنبوب منحنٍ) --- */
    const sRings = Math.max(9, Math.round(14 * scale));
    const sSeg = Math.max(12, Math.round(22 * scale));
    {
      const base = verts.length / 3;
      const stemPal = REGION_INDEX.brainstem || 0;
      for (let i = 0; i <= sRings; i++) {
        const t = i / sRings;
        const cy = -0.16 - 0.74 * t;
        const cz = -0.18 - 0.18 * t;
        const r = 0.185 - 0.085 * t + 0.028 * Math.exp(-Math.pow((t - 0.20) / 0.12, 2));
        for (let j = 0; j < sSeg; j++) {
          const a = (j / sSeg) * TAU;
          addV(Math.cos(a) * r, cy, cz + Math.sin(a) * r * 0.86);
        }
      }
      for (let i = 0; i < sRings; i++) {
        const tm = (i + 0.5) / sRings;
        const ry = -0.16 - 0.74 * tm, rz = -0.18 - 0.18 * tm;
        for (let j = 0; j < sSeg; j++) {
          const j2 = (j + 1) % sSeg;
          addQuad(base + i * sSeg + j, base + i * sSeg + j2, base + (i + 1) * sSeg + j2, base + (i + 1) * sSeg + j, stemPal, 0, ry, rz);
        }
      }
    }

    /* --- النوى العميقة (سُحُب نقطية متوهجة) --- */
    const lobes = [];
    function makeRing(n, f) {
      const a = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) {
        const p = f((k / n) * TAU);
        a[k * 3] = p[0]; a[k * 3 + 1] = p[1]; a[k * 3 + 2] = p[2];
      }
      return a;
    }
    function addFibLobe(reg, side, cx, cy, cz, rx, ry, rz, count) {
      const pal = REGION_INDEX[reg] || 0;
      const pts = new Float32Array(count * 3);
      for (let k = 0; k < count; k++) {
        const u = 1 - 2 * (k + 0.5) / count;
        const rr = Math.sqrt(Math.max(0, 1 - u * u));
        const th = k * 2.399963229728653 + (side > 0 ? 0.7 : 2.1) + rand() * 0.35;
        const f = 0.86 + 0.14 * Math.sqrt(rand());
        pts[k * 3] = side * cx + Math.cos(th) * rr * rx * f;
        pts[k * 3 + 1] = cy + u * ry * f;
        pts[k * 3 + 2] = cz + Math.sin(th) * rr * rz * f;
      }
      const ox = side * cx;
      const rings = [
        makeRing(20, a => [ox + Math.cos(a) * rx, cy + Math.sin(a) * ry * 0.98, cz]),
        makeRing(20, a => [ox + Math.cos(a) * rx, cy, cz + Math.sin(a) * rz]),
        makeRing(20, a => [ox, cy + Math.cos(a) * ry, cz + Math.sin(a) * rz * 0.98])
      ];
      lobes.push({ reg, pal, pts, count, rings, cx: ox, cy, cz, rad: Math.max(rx, ry, rz) });
    }

    function hipCenter(t, side) {
      return [
        side * (0.31 + 0.05 * Math.sin(Math.PI * t)),
        -0.30 + 0.10 * t + 0.12 * Math.sin(Math.PI * t),
        0.24 - 0.62 * t
      ];
    }

    for (const side of [-1, 1]) {
      // الحُصين: أنبوب منحنٍ من الأمام-الأسفل إلى الخلف-الأعلى
      {
        const pal = REGION_INDEX.hippocampus || 0;
        const rings_n = 12, seg = 8, count = rings_n * seg;
        const pts = new Float32Array(count * 3);
        const rings = [];
        const rings_t = [0.1, 0.3, 0.5, 0.7, 0.9];
        let k = 0, sumx = 0, sumy = 0, sumz = 0;
        for (let i = 0; i < rings_t.length; i++) {
          const t = rings_t[i];
          const c = hipCenter(t, side);
          const rad = 0.088 + 0.022 * Math.sin(Math.PI * t);
          rings.push(makeRing(14, a => [c[0] + Math.cos(a) * rad, c[1] + Math.sin(a) * rad, c[2]]));
        }
        for (let i = 0; i < rings_n; i++) {
          const t = (i + 0.5) / rings_n;
          const c = hipCenter(t, side);
          const ccx = c[0], ccy = c[1], ccz = c[2];
          const rad = 0.088 + 0.022 * Math.sin(Math.PI * t);
          for (let j = 0; j < seg; j++) {
            const a = (j / seg) * TAU + i * 0.35;
            pts[k * 3] = ccx + Math.cos(a) * rad;
            pts[k * 3 + 1] = ccy + Math.sin(a) * rad;
            pts[k * 3 + 2] = ccz + ((j & 1) ? 0.018 : -0.018);
            sumx += pts[k * 3]; sumy += pts[k * 3 + 1]; sumz += pts[k * 3 + 2];
            k++;
          }
        }
        lobes.push({ reg: "hippocampus", pal, pts, count, rings, cx: sumx / count, cy: sumy / count, cz: sumz / count, rad: 0.17 });
      }
      addFibLobe("entorhinal", side, 0.34, -0.385, 0.07, 0.10, 0.105, 0.10, 72);
      addFibLobe("amygdala", side, 0.41, -0.30, 0.23, 0.105, 0.095, 0.115, 78);
      addFibLobe("thalamus", side, 0.13, -0.04, -0.10, 0.10, 0.13, 0.19, 88);
      addFibLobe("basal", side, 0.31, 0.07, 0.13, 0.105, 0.155, 0.205, 96);
    }

    /* ميلان النموذج (والنوى) حول المحور العمودي — يطابق ميلان مواضع المناطق */
    const tiltC = Math.cos(MODEL_TILT), tiltS = Math.sin(MODEL_TILT);
    for (let i = 0; i < verts.length; i += 3) {
      const x = verts[i], z = verts[i + 2];
      verts[i] = x * tiltC + z * tiltS;
      verts[i + 2] = -x * tiltS + z * tiltC;
    }
    for (let i = 0; i < qNrm.length; i += 3) {
      const nx = qNrm[i], nz = qNrm[i + 2];
      qNrm[i] = nx * tiltC + nz * tiltS;
      qNrm[i + 2] = -nx * tiltS + nz * tiltC;
    }
    for (let i = 0; i < qCen.length; i += 3) {
      const cx0 = qCen[i], cz0 = qCen[i + 2];
      qCen[i] = cx0 * tiltC + cz0 * tiltS;
      qCen[i + 2] = -cx0 * tiltS + cz0 * tiltC;
    }
    for (let li = 0; li < lobes.length; li++) {
      const lb = lobes[li];
      const pts = lb.pts;
      for (let k = 0; k < pts.length; k += 3) {
        const x = pts[k], z = pts[k + 2];
        pts[k] = x * tiltC + z * tiltS;
        pts[k + 2] = -x * tiltS + z * tiltC;
      }
      for (let ri = 0; ri < lb.rings.length; ri++) {
        const rg = lb.rings[ri];
        for (let k = 0; k < rg.length; k += 3) {
          const x = rg[k], z = rg[k + 2];
          rg[k] = x * tiltC + z * tiltS;
          rg[k + 2] = -x * tiltS + z * tiltC;
        }
      }
      const lx = lb.cx, lz = lb.cz;
      lb.cx = lx * tiltC + lz * tiltS;
      lb.cz = -lx * tiltS + lz * tiltC;
    }

    const nv = verts.length / 3;
    const nq = qPal.length;
    const VX = new Float32Array(nv), VY = new Float32Array(nv), VZ = new Float32Array(nv);
    for (let i = 0; i < nv; i++) { VX[i] = verts[i * 3]; VY[i] = verts[i * 3 + 1]; VZ[i] = verts[i * 3 + 2]; }

    /* تطبيع النورمات على الرؤوس (Smooth normals) لتماسك اللمعان عبر التلافيف */
    const vnx = new Float32Array(nv), vny = new Float32Array(nv), vnz = new Float32Array(nv);
    for (let q = 0; q < nq; q++) {
      const nx = qNrm[q * 3], ny = qNrm[q * 3 + 1], nz = qNrm[q * 3 + 2];
      for (let k = 0; k < 4; k++) {
        const vi = qIdx[q * 4 + k];
        vnx[vi] += nx; vny[vi] += ny; vnz[vi] += nz;
      }
    }
    for (let i = 0; i < nv; i++) {
      const l = Math.hypot(vnx[i], vny[i], vnz[i]) || 1;
      vnx[i] /= l; vny[i] /= l; vnz[i] /= l;
    }
    const qNrmSmooth = new Float32Array(nq * 3);
    for (let q = 0; q < nq; q++) {
      let sx = 0, sy = 0, sz = 0;
      for (let k = 0; k < 4; k++) {
        const vi = qIdx[q * 4 + k];
        sx += vnx[vi]; sy += vny[vi]; sz += vnz[vi];
      }
      // النورم الناعم هو الأساس لتماسك اللمعان، مع لمسة من النورم المسطّح لحدّة الشقوق
      let nx = sx * 0.88 + qNrm[q * 3] * 0.12;
      let ny = sy * 0.88 + qNrm[q * 3 + 1] * 0.12;
      let nz = sz * 0.88 + qNrm[q * 3 + 2] * 0.12;
      const l = Math.hypot(nx, ny, nz) || 1;
      qNrmSmooth[q * 3] = nx / l; qNrmSmooth[q * 3 + 1] = ny / l; qNrmSmooth[q * 3 + 2] = nz / l;
    }

    /* مخازن WebGL: 6 رؤوس لكل رباعية (موقع + نورم ناعم + فهرس اللوحة + إظلام الشق) */
    const gVerts = new Float32Array(nq * 6 * 8);
    {
      const nrmBlend = new Float32Array(nq * 4 * 3);
      for (let q = 0; q < nq; q++) {
        const fx = qNrm[q * 3], fy = qNrm[q * 3 + 1], fz = qNrm[q * 3 + 2];
        for (let k = 0; k < 4; k++) {
          const vi = qIdx[q * 4 + k];
          let nx = vnx[vi] * 0.90 + fx * 0.10;
          let ny = vny[vi] * 0.90 + fy * 0.10;
          let nz = vnz[vi] * 0.90 + fz * 0.10;
          const l = Math.hypot(nx, ny, nz) || 1;
          const o = (q * 4 + k) * 3;
          nrmBlend[o] = nx / l; nrmBlend[o + 1] = ny / l; nrmBlend[o + 2] = nz / l;
        }
      }
      const triOrder = [0, 1, 2, 0, 2, 3];
      let o = 0;
      for (let q = 0; q < nq; q++) {
        const pal = qPal[q];
        for (let t6 = 0; t6 < 6; t6++) {
          const corner = triOrder[t6];
          const vi = qIdx[q * 4 + corner];
          const no = (q * 4 + corner) * 3;
          gVerts[o++] = VX[vi]; gVerts[o++] = VY[vi]; gVerts[o++] = VZ[vi];
          gVerts[o++] = nrmBlend[no]; gVerts[o++] = nrmBlend[no + 1]; gVerts[o++] = nrmBlend[no + 2];
          gVerts[o++] = pal;
          gVerts[o++] = vao[vi];
        }
      }
    }

    const model = {
      detail, nv, nq, VX, VY, VZ,
      QI: Uint16Array.from(qIdx),
      QP: Uint8Array.from(qPal),
      QN: qNrmSmooth,
      QC: Float32Array.from(qCen),
      gVerts, gCount: nq * 6,
      lobes
    };
    modelCache.set(key, model);
    return model;
  }

  /* ==========================================================================
     إنشاء نسخة المحرّك على كانفاس
     ========================================================================== */
  function createBrain(canvas, options) {
    const opts = Object.assign({
      hero: false,
      detail: 1,
      autoRotate: false,
      onSelect: null,
      initialSelected: null,
      initialDeep: false
    }, options || {});

    const ctx = canvas.getContext("2d", { alpha: true });
    // لوحة خارجية لرسم سطح المخ ثم دمجه بتنعيم خفيف يخفي حدود الرباعيات
    const off = document.createElement("canvas");
    const octx = off.getContext("2d", { alpha: true });
    let offW = 0, offH = 0;
    const model = buildModel(opts.detail);
    const { nv, nq, VX, VY, VZ, QI, QP, QN, QC, lobes } = model;

    /* ---------- عارض WebGL للسطح (تظليل لكل بكسل + مخزن عمق) ---------- */
    const glCanvas = document.createElement("canvas");
    let gl = null, glProg = null, glVbo = null, glU = null;
    let glTex = { dark: null, light: null };
    let glAttr = null;

    const GL_VS = [
      "precision highp float;",
      "attribute vec3 aPos;",
      "attribute vec3 aNrm;",
      "attribute float aPal;",
      "attribute float aAo;",
      "uniform float uCosY, uSinY, uCosX, uSinX, uScale, uCx, uCy, uW, uH, uPerspK, uPerspD;",
      "varying vec3 vNrm;",
      "varying float vPal;",
      "varying float vAo;",
      "void main() {",
      "  float lx = aPos.x * uCosY + aPos.z * uSinY;",
      "  float lz = -aPos.x * uSinY + aPos.z * uCosY;",
      "  float ly = aPos.y * uCosX - lz * uSinX;",
      "  float lz2 = aPos.y * uSinX + lz * uCosX;",
      "  float persp = uPerspD / (uPerspD - lz2 * uPerspK);",
      "  float sx = uCx + lx * uScale * persp;",
      "  float sy = uCy - ly * uScale * persp;",
      "  gl_Position = vec4(sx / uW * 2.0 - 1.0, 1.0 - sy / uH * 2.0, -lz2 * 0.45, 1.0);",
      "  float nlx = aNrm.x * uCosY + aNrm.z * uSinY;",
      "  float nlz = -aNrm.x * uSinY + aNrm.z * uCosY;",
      "  float nly = aNrm.y * uCosX - nlz * uSinX;",
      "  float nvz = aNrm.y * uSinX + nlz * uCosX;",
      "  vNrm = vec3(nlx, nly, nvz);",
      "  vPal = aPal;",
      "  vAo = aAo;",
      "}"
    ].join("\n");

    const GL_FS = [
      "#ifdef GL_FRAGMENT_PRECISION_HIGH",
      "precision highp float;",
      "#else",
      "precision mediump float;",
      "#endif",
      "varying vec3 vNrm;",
      "varying float vPal;",
      "varying float vAo;",
      "uniform sampler2D uMatTex;",
      "uniform vec3 uL;",
      "uniform float uAmb, uDif, uRim, uGamma, uSpecMax;",
      "uniform float uHasLes, uLesPal, uGlassSel, uSelPal, uSelMat, uCbPal, uStemPal;",
      "uniform float uPulseSel, uPulseLes, uDeep;",
      "void main() {",
      "  vec3 N = normalize(vNrm);",
      "  float baseMat = 0.0;",
      "  baseMat = mix(baseMat, 1.0, step(abs(vPal - uCbPal), 0.25));",
      "  baseMat = mix(baseMat, 2.0, step(abs(vPal - uStemPal), 0.25));",
      "  float mat = baseMat;",
      "  float focus = 0.0;",
      "  if (uHasLes > 0.5) {",
      "    if (step(abs(vPal - uLesPal), 0.25) > 0.5) { mat = 3.0; focus = 1.0; }",
      "    else { mat = baseMat + 4.0; }",
      "  } else if (uGlassSel > 0.5) {",
      "    if (step(abs(vPal - uSelPal), 0.25) > 0.5 && uSelMat > 0.5) { mat = uSelMat; focus = 1.0; }",
      "    else { mat = baseMat + 4.0; }",
      "  }",
      "  float u = (mat + 0.5) / 16.0;",
      "  vec4 baseP = texture2D(uMatTex, vec2(u, 0.16666667));",
      "  vec4 shadowP = texture2D(uMatTex, vec2(u, 0.5));",
      "  vec3 base = baseP.rgb;",
      "  vec3 shadow = shadowP.rgb;",
      "  float diff = max(dot(N, uL), 0.0);",
      "  vec3 L2 = normalize(vec3(0.58, 0.16, 0.80));",
      "  float diff2 = max(dot(N, L2), 0.0);",
      "  float rim = 1.0 - clamp(abs(N.z), 0.0, 1.0);",
      "  rim = rim * rim;",
      "  float ao = 0.44 + 0.56 * clamp(vAo, 0.0, 1.0);",
      "  float inten = (uAmb + uDif * pow(diff, uGamma) + 0.15 * diff2) * ao + uRim * rim;",
      "  vec3 H = normalize(uL + vec3(0.0, 0.0, 1.0));",
      "  vec3 H2 = normalize(L2 + vec3(0.0, 0.0, 1.0));",
      "  float specMask = 0.40 + 0.60 * clamp(vAo, 0.0, 1.0);",
      "  float spec = pow(max(dot(N, H), 0.0), shadowP.a * 64.0) * baseP.a * specMask;",
      "  spec += pow(max(dot(N, H2), 0.0), 12.0) * 0.16 * baseP.a * specMask;",
      "  float pf = mix(uPulseSel, uPulseLes, step(0.5, uHasLes));",
      "  if (focus > 0.5) { inten += 0.20 * pf; spec *= 1.0 + 1.0 * pf; }",
      "  inten = clamp(inten, 0.0, 1.0);",
      "  vec3 col = mix(shadow, base, inten);",
      "  float sp2 = clamp(spec / uSpecMax, 0.0, 1.0) * uSpecMax;",
      "  col = col + (vec3(1.0, 0.9725, 0.992) - col) * sp2;",
      "  float alpha = 1.0;",
      "  if (uDeep > 0.5) {",
      "    if (focus > 0.5) alpha = 0.95;",
      "    else if (uHasLes > 0.5) alpha = 0.12;",
      "    else if (uGlassSel > 0.5) alpha = 0.24;",
      "    else alpha = 0.30;",
      "  }",
      "  gl_FragColor = vec4(col, alpha);",
      "}"
    ].join("\n");

    function makeMatTexture(theme) {
      const defs = MAT_DEFS_BY_THEME[theme];
      if (!gl || !defs || !defs.length) return null;
      const data = new Uint8Array(16 * 3 * 4);
      for (let m = 0; m < MAT_COUNT; m++) {
        const d = defs[m] || defs[0];
        const o0 = m * 4;
        data[o0] = clamp(Math.round(d.base[0]), 0, 255);
        data[o0 + 1] = clamp(Math.round(d.base[1]), 0, 255);
        data[o0 + 2] = clamp(Math.round(d.base[2]), 0, 255);
        data[o0 + 3] = clamp(Math.round(d.specAmt * 255), 0, 255);
        const o1 = (16 + m) * 4;
        data[o1] = clamp(Math.round(d.shadow[0]), 0, 255);
        data[o1 + 1] = clamp(Math.round(d.shadow[1]), 0, 255);
        data[o1 + 2] = clamp(Math.round(d.shadow[2]), 0, 255);
        data[o1 + 3] = clamp(Math.round((d.specPow / 64) * 255), 0, 255);
      }
      const tex = gl.createTexture();
      if (!tex) return null;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 16, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    }

    function initGL() {
      if (gl || model.gCount <= 0) return;
      try {
        const attrs = { alpha: true, antialias: true, depth: true, preserveDrawingBuffer: true, premultipliedAlpha: true };
        const g = glCanvas.getContext("webgl", attrs) || glCanvas.getContext("experimental-webgl", attrs);
        if (!g) return;
        function sh(type, src) {
          const s = g.createShader(type);
          if (!s) return null;
          g.shaderSource(s, src);
          g.compileShader(s);
          if (!g.getShaderParameter(s, g.COMPILE_STATUS)) return null;
          return s;
        }
        const vs = sh(g.VERTEX_SHADER, GL_VS);
        const fs = sh(g.FRAGMENT_SHADER, GL_FS);
        if (!vs || !fs) return;
        const prog = g.createProgram();
        if (!prog) return;
        g.attachShader(prog, vs);
        g.attachShader(prog, fs);
        g.linkProgram(prog);
        if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;

        const vbo = g.createBuffer();
        if (!vbo) return;
        g.bindBuffer(g.ARRAY_BUFFER, vbo);
        g.bufferData(g.ARRAY_BUFFER, model.gVerts, g.STATIC_DRAW);

        const names = ["uCosY", "uSinY", "uCosX", "uSinX", "uScale", "uCx", "uCy", "uW", "uH",
          "uPerspK", "uPerspD", "uMatTex", "uL", "uAmb", "uDif", "uRim", "uGamma", "uSpecMax",
          "uHasLes", "uLesPal", "uGlassSel", "uSelPal", "uSelMat", "uCbPal", "uStemPal",
          "uPulseSel", "uPulseLes", "uDeep"];
        const U = {};
        for (let i = 0; i < names.length; i++) U[names[i]] = g.getUniformLocation(prog, names[i]);
        const aPos = g.getAttribLocation(prog, "aPos");
        const aNrm = g.getAttribLocation(prog, "aNrm");
        const aPal = g.getAttribLocation(prog, "aPal");
        const aAo = g.getAttribLocation(prog, "aAo");
        if (aPos < 0 || aNrm < 0 || aPal < 0 || aAo < 0) return;

        gl = g; glProg = prog; glVbo = vbo; glU = U;
        glAttr = { pos: aPos, nrm: aNrm, pal: aPal, ao: aAo };
        glTex.dark = makeMatTexture("dark");
        glTex.light = makeMatTexture("light");
        if (!glTex.dark || !glTex.light) { gl = null; return; }
      } catch (_) {
        gl = null;
      }
    }
    initGL();

    const VSX = new Float32Array(nv), VSY = new Float32Array(nv), VSZ = new Float32Array(nv);
    const QD = new Float32Array(nq), QNZ = new Float32Array(nq), QDF = new Float32Array(nq);
    const QRIM = new Float32Array(nq), QCY = new Float32Array(nq), QSP = new Float32Array(nq);
    const order = new Array(nq);
    for (let i = 0; i < nq; i++) order[i] = i;
    const sweepList = new Int32Array(nq);

    // جزيئات محيطة (غبار هولوجرامي)
    const AMB_N = 42;
    const amb = new Float32Array(AMB_N * 4);
    (function () {
      const r = mulberry32(77);
      for (let i = 0; i < AMB_N; i++) {
        amb[i * 4] = r() * TAU;
        amb[i * 4 + 1] = 0.86 + r() * 0.42;
        amb[i * 4 + 2] = r();
        amb[i * 4 + 3] = 0.55 + r() * 0.9;
      }
    })();

    // نقاط الإحداثيات الساخنة (أخذ المركز من بيانات المناطق)
    const hotspots = REGIONS.map((r, i) => ({
      id: r.id, name: (window.ZN && ZN.i18n) ? ZN.i18n.region(r.id).name : r.name, index: i + 1, color: r.color, deep: !!r.deep,
      pos: r.pos, tx: 0, ty: 0, sx: -999, sy: -999, visible: false
    }));
    const hotById = {};
    hotspots.forEach((h, i) => { hotById[h.id] = i; });

    let mqReduce = null;
    try { mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)"); } catch (_) {}
    const reduceMotion = !!(mqReduce && mqReduce.matches);

    let rotX = opts.hero ? -0.10 : 0.16;
    let rotY = opts.hero ? -0.45 : -0.52;
    let zoom = opts.hero ? 0.92 : 1;
    let selected = opts.initialSelected || null;
    let lesionId = null;
    let deepMode = !!opts.initialDeep;
    let hoverHot = -1;
    let autoRotate = !!opts.autoRotate;
    let raf = 0, lastFrame = 0, destroyed = false;
    let dragging = false, activePointer = null, lastX = 0, lastY = 0, moved = 0, velY = 0, velX = 0;
    let cssW = 300, cssH = 300, dpr = 1;

    function isLight() {
      return document.documentElement.getAttribute("data-theme") === "light";
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(60, rect.width);
      cssH = Math.max(60, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const tw = Math.round(cssW * dpr), th = Math.round(cssH * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      if (offW !== tw || offH !== th) {
        offW = tw; offH = th;
        off.width = tw; off.height = th;
      }
      requestDraw();
    }

    function requestDraw() {
      if (destroyed || raf) return;
      raf = requestAnimationFrame(frame);
    }

    function frame(now) {
      raf = 0;
      if (destroyed) return;
      const minDelta = opts.hero ? 34 : 22; // حد أقصى ~30/45 إطارًا في الثانية
      if (lastFrame && now - lastFrame < minDelta) {
        raf = requestAnimationFrame(frame);
        return;
      }
      lastFrame = now;

      if (!dragging) {
        if (!reduceMotion && Math.abs(velY) + Math.abs(velX) > 0.00025) {
          rotY += velY; rotX = clamp(rotX + velX, -1.12, 1.12);
          velY *= 0.93; velX *= 0.93;
        } else if (autoRotate && !reduceMotion) {
          rotY += 0.0042;
        }
      }

      draw(now);

      const animating = !reduceMotion && (!!selected || !!lesionId);
      const stillMoving = dragging || (!reduceMotion && Math.abs(velY) + Math.abs(velX) > 0.00025) || (autoRotate && !reduceMotion) || animating;
      if (stillMoving) raf = requestAnimationFrame(frame);
    }

    /* ---------- عناصر الرسم المساعدة ---------- */
    function glowAt(x, y, r, rgb, alpha) {
      if (r <= 0.5 || alpha <= 0.003) return;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(rgb, alpha));
      g.addColorStop(0.45, rgba(rgb, alpha * 0.42));
      g.addColorStop(1, rgba(rgb, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    function drawBackdrop(w, h, cx, cy, light) {
      const R = Math.max(w, h) * 0.58;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, R);
      if (light) {
        g.addColorStop(0, "rgba(14,127,116,0.10)");
        g.addColorStop(0.5, "rgba(156,108,31,0.05)");
        g.addColorStop(1, "rgba(255,255,255,0)");
      } else {
        g.addColorStop(0, "rgba(62,150,192,0.17)");
        g.addColorStop(0.5, "rgba(95,214,198,0.06)");
        g.addColorStop(0.82, "rgba(217,179,112,0.025)");
        g.addColorStop(1, "rgba(0,0,0,0)");
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    function drawPedestal(w, h, cx, cy, scale, light, t) {
      const py = Math.min(h * 0.93, cy + scale * 1.0);
      const rx = scale * 0.66;
      const ry = rx * 0.19;
      const col = light ? "14,127,116" : "95,214,198";
      ctx.save();
      const bg = ctx.createRadialGradient(cx, py, 0, cx, py, rx * 1.15);
      bg.addColorStop(0, "rgba(" + col + "," + (light ? 0.10 : 0.15) + ")");
      bg.addColorStop(1, "rgba(" + col + ",0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(cx, py, rx * 1.15, ry * 2.1, 0, 0, TAU);
      ctx.fill();
      const rings = [[1.0, 0.42, [7, 8], 1.3], [0.70, 0.26, [], 1], [0.42, 0.17, [3, 6], 1]];
      for (let k = 0; k < rings.length; k++) {
        const rg = rings[k];
        ctx.beginPath();
        ctx.ellipse(cx, py, rx * rg[0], ry * rg[0], 0, 0, TAU);
        ctx.strokeStyle = "rgba(" + col + "," + rg[1] + ")";
        ctx.lineWidth = rg[3];
        ctx.setLineDash(rg[2]);
        ctx.lineDashOffset = (k % 2 ? -1 : 1) * t * 0.012 * (k + 1);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      const a0 = t * 0.0007;
      for (let k = 0; k < 2; k++) {
        const a = a0 + k * Math.PI;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * rx, py + Math.sin(a) * ry, 2.2, 0, TAU);
        ctx.fillStyle = "rgba(" + col + "," + (light ? 0.75 : 0.9) + ")";
        ctx.fill();
      }
      ctx.restore();
    }

    /* ---------- رسم سطح المخ عبر WebGL (تظليل لكل بكسل) ---------- */
    const LIGHT_DIR = [-0.34, 0.60, 0.72];
    const GL_LX = LIGHT_DIR[0], GL_LY = LIGHT_DIR[1], GL_LZ = LIGHT_DIR[2];
    const GL_LN = Math.hypot(GL_LX, GL_LY, GL_LZ) || 1;

    function renderGL(wCss, hCss, cx, cy, scale, cosY, sinY, cosX, sinX, light, pulse, pulse2, selPal, lesPal, hasLes, glassSel) {
      const g = gl;
      if (!g) return false;
      try {
        const tw = Math.max(1, canvas.width), th = Math.max(1, canvas.height);
        if (glCanvas.width !== tw || glCanvas.height !== th) {
          glCanvas.width = tw;
          glCanvas.height = th;
        }
        g.viewport(0, 0, tw, th);
        g.disable(g.CULL_FACE);
        g.enable(g.DEPTH_TEST);
        g.depthFunc(g.LESS);
        g.depthMask(true);
        g.enable(g.BLEND);
        g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA);
        g.clearColor(0, 0, 0, 0);
        g.clearDepth(1);
        g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
        g.useProgram(glProg);
        g.bindBuffer(g.ARRAY_BUFFER, glVbo);
        const stride = 32;
        g.enableVertexAttribArray(glAttr.pos);
        g.vertexAttribPointer(glAttr.pos, 3, g.FLOAT, false, stride, 0);
        g.enableVertexAttribArray(glAttr.nrm);
        g.vertexAttribPointer(glAttr.nrm, 3, g.FLOAT, false, stride, 12);
        g.enableVertexAttribArray(glAttr.pal);
        g.vertexAttribPointer(glAttr.pal, 1, g.FLOAT, false, stride, 24);
        g.enableVertexAttribArray(glAttr.ao);
        g.vertexAttribPointer(glAttr.ao, 1, g.FLOAT, false, stride, 28);

        const U = glU;
        g.uniform1f(U.uCosY, cosY); g.uniform1f(U.uSinY, sinY);
        g.uniform1f(U.uCosX, cosX); g.uniform1f(U.uSinX, sinX);
        g.uniform1f(U.uScale, scale);
        g.uniform1f(U.uCx, cx); g.uniform1f(U.uCy, cy);
        g.uniform1f(U.uW, wCss); g.uniform1f(U.uH, hCss);
        g.uniform1f(U.uPerspK, 0.95); g.uniform1f(U.uPerspD, 4.2);

        const themeKey = light ? "light" : "dark";
        const cfg = LIGHT_CFG[themeKey];
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(g.TEXTURE_2D, glTex[themeKey]);
        g.uniform1i(U.uMatTex, 0);
        g.uniform3f(U.uL, GL_LX / GL_LN, GL_LY / GL_LN, GL_LZ / GL_LN);
        g.uniform1f(U.uAmb, cfg.amb);
        g.uniform1f(U.uDif, cfg.dif);
        g.uniform1f(U.uRim, cfg.rim);
        g.uniform1f(U.uGamma, cfg.gamma);
        g.uniform1f(U.uSpecMax, SPEC_MAX);

        g.uniform1f(U.uHasLes, hasLes ? 1 : 0);
        g.uniform1f(U.uLesPal, lesPal);
        g.uniform1f(U.uGlassSel, glassSel ? 1 : 0);
        g.uniform1f(U.uSelPal, selPal);
        const selMat = glassSel && SEL_MAT_BY_PAL[selPal] !== undefined ? SEL_MAT_BY_PAL[selPal] : 0;
        g.uniform1f(U.uSelMat, selMat);
        g.uniform1f(U.uCbPal, REGION_INDEX.cerebellum || 0);
        g.uniform1f(U.uStemPal, REGION_INDEX.brainstem || 0);
        g.uniform1f(U.uPulseSel, pulse);
        g.uniform1f(U.uPulseLes, pulse2);
        g.uniform1f(U.uDeep, deepMode ? 1 : 0);

        g.drawArrays(g.TRIANGLES, 0, model.gCount);
        return true;
      } catch (_) {
        return false;
      }
    }

    /* ---------- الرسم ---------- */
    const tmp = { x: 0, y: 0, z: 0 };

    function draw(now) {
      const w = cssW, h = cssH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, w, h);

      const light = isLight();
      const t = reduceMotion ? 0 : (now || 0);
      const cx = w / 2, cy = h * 0.47;
      const scale = Math.min(w / 2.42, h / 2.16) * zoom;
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
      const hero = !!opts.hero;
      const sizeBase = clamp(Math.min(w, h) / 245, 1.15, 2.35) * (hero ? 0.92 : 1);
      const perspK = 0.95, perspD = 4.2;

      function projectP(x, y, z, out) {
        const lx = x * cosY + z * sinY;
        const lz = -x * sinY + z * cosY;
        const ly = y * cosX - lz * sinX;
        const lz2 = y * sinX + lz * cosX;
        const persp = perspD / (perspD - lz2 * perspK);
        out.x = cx + lx * scale * persp;
        out.y = cy - ly * scale * persp;
        out.z = lz2;
        return out;
      }

      drawBackdrop(w, h, cx, cy, light);
      drawPedestal(w, h, cx, cy, scale, light, t);

      const selPal = selected ? (REGION_INDEX[selected] || 0) : 0;
      const lesPal = lesionId ? (REGION_INDEX[lesionId] || 0) : 0;
      const hasLes = lesPal > 0;
      const hasSel = selPal > 0;
      const glassSel = hasSel && !(hasLes && selPal === lesPal);
      const pulse = 0.5 + 0.5 * Math.sin(t / 150);
      const pulse2 = 0.5 + 0.5 * Math.sin(t / 250);

      let useGL = false;
      if (gl) {
        useGL = renderGL(w, h, cx, cy, scale, cosY, sinY, cosX, sinX, light, pulse, pulse2, selPal, lesPal, hasLes, glassSel);
        if (useGL) {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "source-over";
          ctx.drawImage(glCanvas, 0, 0);
          ctx.restore();
        }
      }
      if (!useGL) {
      /* ---- إسقاط الرؤوس ---- */
      for (let i = 0; i < nv; i++) {
        const x = VX[i], y = VY[i], z = VZ[i];
        const lx = x * cosY + z * sinY;
        const lz = -x * sinY + z * cosY;
        const ly = y * cosX - lz * sinX;
        const lz2 = y * sinX + lz * cosX;
        const persp = perspD / (perspD - lz2 * perspK);
        VSX[i] = cx + lx * scale * persp;
        VSY[i] = cy - ly * scale * persp;
        VSZ[i] = lz2;
      }

      /* ---- تجهيز الرباعيات: عمق، اتجاه، إضاءة منتشرة ولمعة ---- */
      const themeKey = light ? "light" : "dark";
      const cfg = LIGHT_CFG[themeKey];
      const lutSet = SHADE_LUT[themeKey];
      const specSet = MAT_SPEC[themeKey];
      const LX = LIGHT_DIR[0], LY = LIGHT_DIR[1], LZ = LIGHT_DIR[2];
      const hLen = Math.hypot(LX, LY, LZ + 1) || 1;
      const HX = LX / hLen, HY = LY / hLen, HZ = (LZ + 1) / hLen;

      for (let q = 0; q < nq; q++) {
        const q4 = q * 4;
        const i0 = QI[q4], i1 = QI[q4 + 1], i2 = QI[q4 + 2], i3 = QI[q4 + 3];
        QD[q] = (VSZ[i0] + VSZ[i1] + VSZ[i2] + VSZ[i3]) * 0.25;
        const nx = QN[q * 3], ny = QN[q * 3 + 1], nz = QN[q * 3 + 2];
        const nlx = nx * cosY + nz * sinY;
        const nlz = -nx * sinY + nz * cosY;
        const nly = ny * cosX - nlz * sinX;
        const nvz = ny * sinX + nlz * cosX;
        QNZ[q] = nvz;
        const d = nlx * LX + nly * LY + nvz * LZ;
        QDF[q] = d > 0 ? d : 0;
        const az = nvz < 0 ? -nvz : nvz;
        const rim = 1 - (az > 1 ? 1 : az);
        QRIM[q] = rim * rim;
        const hd = nlx * HX + nly * HY + nvz * HZ;
        QSP[q] = hd > 0 ? hd : 0;
        const cxm = QC[q * 3], cym = QC[q * 3 + 1], czm = QC[q * 3 + 2];
        const clz = -cxm * sinY + czm * cosY;
        QCY[q] = cym * cosX - clz * sinX;
      }
      order.sort((a, b) => QD[a] - QD[b]);

      /* ---- المرور الرئيسي: سطح واقعي مصمت مرتّب من الخلف إلى الأمام ---- */
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.globalCompositeOperation = "source-over";
      octx.globalAlpha = 1;
      octx.clearRect(0, 0, w, h);
      octx.lineJoin = "round";
      octx.lineCap = "round";
      let lastAlpha = -1;

      for (let k = 0; k < nq; k++) {
        const q = order[k];
        const pal = QP[q];
        let mat, focus = false;
        if (hasLes) {
          if (pal === lesPal) { mat = MAT_LESION; focus = true; }
          else mat = (BASE_MAT_BY_PAL[pal] || 0) + 4;
        } else if (glassSel) {
          const sm = SEL_MAT_BY_PAL[pal];
          if (pal === selPal && sm !== undefined) { mat = sm; focus = true; }
          else mat = (BASE_MAT_BY_PAL[pal] || 0) + 4;
        } else {
          mat = BASE_MAT_BY_PAL[pal] || 0;
        }

        // في وضع البنى العميقة تصبح القشرة شبه شفافة (عرض تشريحي داخلي)
        let alpha = 1;
        if (deepMode) {
          if (focus) alpha = 0.95;
          else if (hasLes) alpha = 0.12;
          else if (glassSel) alpha = 0.24;
          else alpha = 0.30;
        }

        let inten = cfg.amb + cfg.dif * Math.pow(QDF[q], cfg.gamma) + cfg.rim * QRIM[q];
        const sp = specSet[mat];
        let spec = QSP[q] > 0 ? Math.pow(QSP[q], sp.pow) * sp.amt : 0;
        if (focus) {
          const pu = hasLes ? pulse2 : pulse;
          inten += 0.20 * pu;
          spec *= 1 + 1.0 * pu;
        }
        if (inten < 0) inten = 0; else if (inten > 1) inten = 1;
        let si = (spec / SPEC_MAX * 7 + 0.5) | 0;
        if (si > 7) si = 7; else if (si < 0) si = 0;
        const di = (inten * 63 + 0.5) | 0;
        const fill = lutSet[mat][di * 8 + si];

        if (alpha !== lastAlpha) { octx.globalAlpha = alpha; lastAlpha = alpha; }
        const q4 = q * 4;
        const i0 = QI[q4], i1 = QI[q4 + 1], i2 = QI[q4 + 2], i3 = QI[q4 + 3];
        octx.beginPath();
        octx.moveTo(VSX[i0], VSY[i0]);
        octx.lineTo(VSX[i1], VSY[i1]);
        octx.lineTo(VSX[i2], VSY[i2]);
        octx.lineTo(VSX[i3], VSY[i3]);
        octx.closePath();
        octx.fillStyle = fill;
        octx.fill();
        // حدّ بنفس اللون لسدّ الفواصل الدقيقة بين الرباعيات
        octx.strokeStyle = fill;
        octx.lineWidth = alpha < 1 ? 0.6 : 0.85;
        octx.stroke();
      }
      octx.globalAlpha = 1;

      // دمج سطح المخ مع تنعيم خفيف (يزيل تجزّؤ المضلعات ويحوّله إلى سطح لامع متصل)
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      const blurPx = (hero ? 0.8 : 1.0) * dpr;
      try {
        if ("filter" in ctx && typeof ctx.filter === "string") ctx.filter = "blur(" + blurPx.toFixed(2) + "px)";
      } catch (_) {}
      ctx.drawImage(off, 0, 0);
      try { ctx.filter = "none"; } catch (_) {}
      ctx.restore();
      }

      /* ---- الطبقة المضيئة (جمع ضوئي في السمة الداكنة) ---- */
      ctx.globalCompositeOperation = light ? "source-over" : "lighter";
      const tg = light ? CODE_RGB.light : CODE_RGB.dark;

      // (أ) هالة المنطقة المختارة أو المصابة عند مركزها
      if (hasLes && REGION_BY_ID[lesionId]) {
        const p = REGION_BY_ID[lesionId].pos;
        projectP(p[0], p[1], p[2], tmp);
        const rr = (CORE_PALS[lesPal] ? 0.34 : 0.30) * scale * (perspD / (perspD - tmp.z * perspK));
        glowAt(tmp.x, tmp.y, rr, LESION_RGB[light ? "light" : "dark"], (light ? 0.13 : 0.24) * (0.78 + 0.22 * Math.sin(t / 220)));
      } else if (glassSel && REGION_BY_ID[selected]) {
        const p = REGION_BY_ID[selected].pos;
        projectP(p[0], p[1], p[2], tmp);
        const rr = 0.30 * scale * (perspD / (perspD - tmp.z * perspK));
        const c = tg[selPal] || NEUTRAL_RGB;
        glowAt(tmp.x, tmp.y, rr, c, (light ? 0.09 : 0.17) * (0.75 + 0.25 * pulse));
      }

      // (ب) النوى العميقة المتوهجة
      if (deepMode) {
        for (let li = 0; li < lobes.length; li++) {
          const lb = lobes[li];
          const isLes = hasLes && lb.pal === lesPal;
          const isSel = !isLes && hasSel && lb.pal === selPal;
          let wt = 1;
          if (hasLes) wt = isLes ? 1.40 : (glassSel && isSel ? 0.90 : 0.24);
          else if (hasSel) wt = isSel ? 1.40 : 0.24;
          else wt = 0.80;

          projectP(lb.cx, lb.cy, lb.cz, tmp);
          const gr = lb.rad * 3.4 * scale * (perspD / (perspD - tmp.z * perspK));
          const rgb = isLes ? LESION_RGB[light ? "light" : "dark"] : tg[lb.pal];
          if (isLes) {
            const fl = 0.64 + 0.36 * Math.abs(Math.sin(t / 150 + li * 1.3));
            glowAt(tmp.x, tmp.y, gr, rgb, (light ? 0.20 : 0.34) * wt * fl);
          } else {
            const pu = isSel && wt > 1 ? (0.82 + 0.18 * pulse) : 1;
            glowAt(tmp.x, tmp.y, gr, rgb, (light ? 0.15 : 0.25) * wt * pu);
          }

          const pts = lb.pts, cnt = lb.count;
          const ptCode = isLes ? CODE_LES_FILL : lb.pal;
          const ringCode = isLes ? CODE_LES_EDGE : lb.pal;
          const big = isLes || (isSel && wt > 1);

          // حلقات هيكلية: إطار هولوجرامي يحدّد شكل النواة
          const ringA = Math.min(0.9, (light ? 0.28 : 0.15) * wt + (big ? 0.10 : 0));
          if (ringA > 0.03) {
            ctx.strokeStyle = colStr(ringCode, ringA, light);
            ctx.lineWidth = 1;
            const rings = lb.rings;
            for (let ri = 0; ri < rings.length; ri++) {
              const rg = rings[ri];
              const rn = rg.length / 3;
              ctx.beginPath();
              for (let k = 0; k < rn; k++) {
                const px0 = rg[k * 3], py0 = rg[k * 3 + 1], pz0 = rg[k * 3 + 2];
                const lx = px0 * cosY + pz0 * sinY;
                const lz = -px0 * sinY + pz0 * cosY;
                const ly = py0 * cosX - lz * sinX;
                const lz2 = py0 * sinX + lz * cosX;
                const persp = perspD / (perspD - lz2 * perspK);
                const sx = cx + lx * scale * persp, sy = cy - ly * scale * persp;
                if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
              }
              ctx.closePath();
              ctx.stroke();
            }
          }

          for (let k = 0; k < cnt; k++) {
            const px0 = pts[k * 3], py0 = pts[k * 3 + 1], pz0 = pts[k * 3 + 2];
            const lx = px0 * cosY + pz0 * sinY;
            const lz = -px0 * sinY + pz0 * cosY;
            const ly = py0 * cosX - lz * sinX;
            const lz2 = py0 * sinX + lz * cosX;
            const persp = perspD / (perspD - lz2 * perspK);
            const sx = cx + lx * scale * persp, sy = cy - ly * scale * persp;
            if (sx < -12 || sx > w + 12 || sy < -12 || sy > h + 12) continue;
            const d01 = clamp((lz2 + 1.1) / 2.2, 0, 1);
            let pa = (0.15 + 0.52 * d01) * wt;
            if (isLes) pa *= 0.62 + 0.38 * Math.abs(Math.sin(t / 120 + k * 0.9));
            if (pa > 0.97) pa = 0.97;
            if (pa < 0.03) continue;
            const sz = (1.35 + 1.5 * d01) * sizeBase * (hero ? 0.9 : 1) * (big ? 1.22 : 1) * (light ? 0.9 : 1);
            ctx.fillStyle = colStr(ptCode, pa, light);
            ctx.fillRect(sx - sz * 0.5, sy - sz * 0.5, sz, sz);
          }
        }
      }

      // (ج) إشارة الإصابة: موجات متوسعة وقرص تنبيه
      if (hasLes && REGION_BY_ID[lesionId]) {
        const p = REGION_BY_ID[lesionId].pos;
        projectP(p[0], p[1], p[2], tmp);
        const lp = { x: tmp.x, y: tmp.y };
        const lrgb = LESION_RGB[light ? "light" : "dark"];
        for (let k = 0; k < 3; k++) {
          const ph = ((t / 1500) + k / 3) % 1;
          const rr = (0.045 + 0.21 * ph) * scale;
          ctx.beginPath();
          ctx.ellipse(lp.x, lp.y, rr, rr * 0.86, 0, 0, TAU);
          ctx.strokeStyle = rgba(lrgb, (1 - ph) * (light ? 0.55 : 0.62));
          ctx.lineWidth = 1.6 * (1 - ph * 0.5);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = "source-over";
        const br = 8.2 + 0.9 * Math.sin(t / 150);
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, br, 0, TAU);
        ctx.fillStyle = light ? "#c0392b" : "rgba(255,96,96,0.96)";
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = light ? "#ffffff" : "rgba(255,226,220,0.9)";
        ctx.stroke();
        ctx.fillStyle = light ? "#ffffff" : "#2a0606";
        ctx.font = "800 12px 'Segoe UI', Tahoma, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("!", lp.x, lp.y + 0.5);
      }
      ctx.globalCompositeOperation = "source-over";

      /* ---- الإحداثيات الساخنة: إسقاط، ثم فصل العلامات المتقاربة ---- */
      const gold = light ? "#9c6c1f" : "#e6c587";
      const goldFill = light ? "#9c6c1f" : "#d9b370";
      const inkDark = "#140f06";
      const visHot = [];

      for (let i = 0; i < hotspots.length; i++) {
        const hs = hotspots[i];
        hs.visible = false;
        if (hs.deep && !deepMode) continue;
        projectP(hs.pos[0], hs.pos[1], hs.pos[2], tmp);
        hs.tx = tmp.x; hs.ty = tmp.y;
        hs.sx = tmp.x; hs.sy = tmp.y;
        if (tmp.x < -30 || tmp.x > w + 30 || tmp.y < -30 || tmp.y > h + 30) continue;
        hs.visible = true;
        visHot.push(i);
      }

      // تنافر محدود بين العلامات (حتمي) ثم تثبيتها داخل حدود اللوحة
      const minSep = opts.hero ? 21 : 26;
      const pad = 13;
      for (let iter = 0; iter < 12; iter++) {
        for (let a = 0; a < visHot.length; a++) {
          for (let b = a + 1; b < visHot.length; b++) {
            const A = hotspots[visHot[a]], B = hotspots[visHot[b]];
            let dx = B.sx - A.sx, dy = B.sy - A.sy;
            let d = Math.hypot(dx, dy);
            if (d >= minSep) continue;
            if (d < 0.01) {
              dx = ((a + b) % 2 ? 1 : -1) * 0.7;
              dy = ((a + 2 * b) % 2 ? 1 : -1) * 0.7;
              d = 1;
            }
            const ux = dx / d, uy = dy / d, push = (minSep - d) * 0.5;
            A.sx -= ux * push; A.sy -= uy * push;
            B.sx += ux * push; B.sy += uy * push;
          }
        }
        for (let k = 0; k < visHot.length; k++) {
          const hs = hotspots[visHot[k]];
          hs.sx = clamp(hs.sx, pad, w - pad);
          hs.sy = clamp(hs.sy, pad, h - pad);
        }
      }

      for (let k = 0; k < visHot.length; k++) {
        const i = visHot[k];
        const hs = hotspots[i];
        const sx = hs.sx, sy = hs.sy;
        const sel = selected === hs.id;
        const hov = hoverHot === i;
        const isLesHot = hasLes && lesionId === hs.id;
        const rad = sel ? 11.5 : hov ? 11 : 9.5;
        const ringCol = isLesHot ? (light ? "#b3312c" : "#ff7b7b") : gold;
        const fillCol = isLesHot ? (light ? "#c0392b" : "#ff8a8a") : goldFill;
        const hotInk = isLesHot ? (light ? "#ffffff" : "#2a0606") : inkDark;
        const cyanRing = light ? "#0e7f74" : "#5fd6c6";

        // خط إشارة من موضع البنية إلى العلامة المُزاحة
        if (Math.hypot(sx - hs.tx, sy - hs.ty) > 2.5) {
          ctx.strokeStyle = (sel || isLesHot) ? ringCol : (light ? "rgba(122,90,34,0.5)" : "rgba(230,197,135,0.5)");
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(hs.tx, hs.ty);
          ctx.lineTo(sx, sy);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(hs.tx, hs.ty, 2, 0, TAU);
          ctx.fillStyle = (sel || isLesHot) ? fillCol : hs.color;
          ctx.fill();
        }

        if (sel || hov || isLesHot) {
          ctx.beginPath();
          ctx.arc(sx, sy, rad + 4 + 2.5 * Math.sin(t / 260 + i), 0, TAU);
          ctx.strokeStyle = sel ? ringCol : (isLesHot ? ringCol : cyanRing);
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, TAU);
        ctx.fillStyle = sel ? fillCol : (light ? "rgba(255,253,248,0.94)" : "rgba(7,13,24,0.86)");
        ctx.fill();
        ctx.lineWidth = sel ? 1.6 : 1.4;
        ctx.strokeStyle = sel ? (isLesHot ? (light ? "#7a1a16" : "#3b0c0c") : (light ? "#f7ecd6" : "#1a1305")) : hs.color;
        if (light && !sel) ctx.strokeStyle = "#7a5a22";
        ctx.stroke();

        ctx.fillStyle = sel ? hotInk : (light ? "#4a3510" : "#f1d9a4");
        ctx.font = "700 " + (opts.hero ? 9 : 10) + "px 'Segoe UI', Tahoma, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(hs.index), sx, sy + 0.5);
      }

      /* ---- بطاقة الاسم عند التحويم أو الاختيار ---- */
      if (!opts.hero) {
        let target = -1;
        if (selected && hotById[selected] !== undefined) target = hotById[selected];
        else if (hoverHot >= 0) target = hoverHot;
        if (target >= 0 && hotspots[target].visible) {
          const hs = hotspots[target];
          ctx.font = "600 12px 'Segoe UI', 'Noto Sans Arabic', Tahoma, sans-serif";
          ctx.direction = "rtl";
          const textW = ctx.measureText(hs.name).width;
          const padX = 10, ph = 26;
          const bw = textW + padX * 2;
          // اختيار موضع للبطاقة لا يغطي علامة أخرى إن أمكن (أعلى، أسفل، يمين، يسار)
          const gapV = 29;
          const cands = [
            { x: hs.sx - bw / 2, y: hs.sy - gapV - ph },
            { x: hs.sx - bw / 2, y: hs.sy + gapV },
            { x: hs.sx + gapV, y: hs.sy - ph / 2 },
            { x: hs.sx - gapV - bw, y: hs.sy - ph / 2 }
          ];
          let bx = clamp(hs.sx - bw / 2, 6, w - bw - 6);
          let by = clamp(hs.sy - 42, 6, h - ph - 6);
          let bestScore = Infinity;
          for (let c = 0; c < cands.length; c++) {
            const cx0 = clamp(cands[c].x, 6, w - bw - 6);
            const cy0 = clamp(cands[c].y, 6, h - ph - 6);
            let score = c * 0.5;
            for (let k = 0; k < visHot.length; k++) {
              const o = hotspots[visHot[k]];
              if (o === hs) continue;
              const nx = clamp(o.sx, cx0, cx0 + bw), ny = clamp(o.sy, cy0, cy0 + ph);
              const dist = Math.hypot(o.sx - nx, o.sy - ny);
              if (dist < 13) score += 14 - dist;
            }
            if (score < bestScore) { bestScore = score; bx = cx0; by = cy0; }
          }

          const lesHot = hasLes && lesionId === hs.id;
          ctx.fillStyle = light ? "rgba(255,252,244,0.95)" : "rgba(8,15,29,0.92)";
          ctx.strokeStyle = lesHot
            ? (light ? "rgba(179,49,44,0.6)" : "rgba(255,110,110,0.65)")
            : (light ? "rgba(120,84,24,0.4)" : "rgba(217,179,112,0.45)");
          ctx.lineWidth = 1;
          roundRect(ctx, bx, by, bw, ph, 9);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = lesHot ? (light ? "#8f2420" : "#ffc9c2") : (light ? "#5a3d0c" : "#f1d9a4");
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(hs.name, bx + bw / 2, by + ph / 2 + 0.5);
          ctx.direction = "inherit";
        }
      }
    }

    function roundRect(c, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + rr, y);
      c.arcTo(x + w, y, x + w, y + h, rr);
      c.arcTo(x + w, y + h, x, y + h, rr);
      c.arcTo(x, y + h, x, y, rr);
      c.arcTo(x, y, x + w, y, rr);
      c.closePath();
    }

    /* ---------- تفاعل المؤشر ---------- */
    function findHotspot(clientX, clientY, radius) {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left, y = clientY - rect.top;
      let best = -1, bestD = radius;
      for (let i = 0; i < hotspots.length; i++) {
        const hs = hotspots[i];
        if (!hs.visible) continue;
        const d = Math.hypot(hs.sx - x, hs.sy - y);
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    }

    function onPointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; activePointer = e.pointerId;
      lastX = e.clientX; lastY = e.clientY; moved = 0; velY = 0; velX = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      canvas.style.cursor = "grabbing";
    }

    function onPointerMove(e) {
      if (dragging && e.pointerId === activePointer) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        moved += Math.abs(dx) + Math.abs(dy);
        velY = dx * 0.0075;
        velX = dy * 0.0052;
        rotY += velY;
        rotX = clamp(rotX + velX, -1.12, 1.12);
        requestDraw();
        return;
      }
      if (opts.hero) return;
      const idx = findHotspot(e.clientX, e.clientY, 18);
      if (idx !== hoverHot) {
        hoverHot = idx;
        canvas.style.cursor = idx >= 0 ? "pointer" : "grab";
        requestDraw();
      }
    }

    function endDrag(e) {
      if (!dragging || (e && e.pointerId !== undefined && e.pointerId !== activePointer)) return;
      dragging = false; activePointer = null;
      canvas.style.cursor = "grab";
      try { if (e) canvas.releasePointerCapture(e.pointerId); } catch (_) {}

      if (e && e.type === "pointerup" && moved < 7 && !opts.hero) {
        const idx = findHotspot(e.clientX, e.clientY, 22);
        if (idx >= 0) {
          const id = hotspots[idx].id;
          if (typeof opts.onSelect === "function") opts.onSelect(id);
        }
      }
      if (reduceMotion) { velX = 0; velY = 0; }
      if (Math.abs(velY) + Math.abs(velX) > 0.0015) requestDraw();
    }

    function onPointerLeave() {
      if (hoverHot !== -1) { hoverHot = -1; canvas.style.cursor = "grab"; requestDraw(); }
    }

    function onWheel(e) {
      if (opts.hero) return;
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.92 : 1.08;
      zoom = clamp(zoom * factor, 0.66, 1.65);
      requestDraw();
    }

    function onDblClick() {
      if (opts.hero) return;
      rotX = 0.16; rotY = -0.52; zoom = 1;
      requestDraw();
    }

    canvas.style.cursor = "grab";
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("dblclick", onDblClick);

    const ro = ("ResizeObserver" in window) ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(canvas);
    window.addEventListener("resize", resize);

    resize();

    /* ---------- الواجهة البرمجية ---------- */
    return {
      setSelected(id) {
        selected = (id && REGION_INDEX[id]) ? id : null;
        requestDraw();
      },
      getSelected() { return selected; },
      getView() { return { rotX, rotY, zoom }; },
      setLesion(id) {
        lesionId = (id && REGION_INDEX[id]) ? id : null;
        requestDraw();
      },
      getLesion() { return lesionId; },
      setDeep(on) {
        deepMode = !!on;
        requestDraw();
      },
      isDeep() { return deepMode; },
      setAutoRotate(on) {
        autoRotate = !!on;
        if (autoRotate) requestDraw();
      },
      isAutoRotate() { return autoRotate; },
      zoomBy(factor) {
        zoom = clamp(zoom * factor, 0.66, 1.65);
        requestDraw();
      },
      resetView() {
        rotX = 0.16; rotY = -0.52; zoom = 1; velX = velY = 0;
        requestDraw();
      },
      refresh() { requestDraw(); },
      destroy() {
        destroyed = true;
        if (raf) cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        window.removeEventListener("resize", resize);
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", endDrag);
        canvas.removeEventListener("pointercancel", endDrag);
        canvas.removeEventListener("pointerleave", onPointerLeave);
        canvas.removeEventListener("wheel", onWheel);
        canvas.removeEventListener("dblclick", onDblClick);
      }
    };
  }

  ZN.brain3d = { create: createBrain, regions: REGIONS };
})();
