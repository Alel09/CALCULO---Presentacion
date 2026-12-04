// ============================================================================
// 0. VARIABLE MAESTRA DE LA FÓRMULA (EDITA SOLO AQUÍ PARA CAMBIAR TODO)
// ============================================================================
const MODELO_CONFIG = {
    formulaLatex: "72 - 2t^2",  // <- Cambia aquí tu fórmula definitiva (usa 't' como minutos)
    tMuestra: 3,                 // <- Instante intermedio a evaluar en la solución (en minutos)
    tMaxSimulacion: 10           // <- Tiempo máximo de búsqueda si H(t) tarda en llegar a 0
};

// ============================================================================
// 1. MOTOR DE CÁLCULO GLOBAL DEL MODELO
// ============================================================================
const ECG_SLIDE = 3;
const GRAPH_SLIDE = 8;

let currentSlide = 0;
const slides = document.querySelectorAll('.slide');

// Estado del modelo global (diapositivas 4 a 10)
let mainFormulaLatex = MODELO_CONFIG.formulaLatex;
let mainFn = null;
let mainD1Fn = null;
let mainD2Fn = null;
let mainD1Tex = "";
let mainD2Tex = "";
let modeloStats = {};

// Estado del graficador (diapositiva 9)
let latexFunction = MODELO_CONFIG.formulaLatex;
let compiledMathFn = null;
let derivFn = null;
let deriv2Fn = null;
let derivTex = "";
let deriv2Tex = "";

function latexToMathJs(latexStr) {
    let expr = latexStr.trim();
    for (let i = 0; i < 4; i++) {
        expr = expr.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
    }
    expr = expr.replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)');
    expr = expr.replace(/\\sin/g, 'sin');
    expr = expr.replace(/\\cos/g, 'cos');
    expr = expr.replace(/\\tan/g, 'tan');
    expr = expr.replace(/\\ln/g, 'log');
    expr = expr.replace(/\\log/g, 'log10');
    expr = expr.replace(/\\exp/g, 'exp');
    expr = expr.replace(/\\pi/g, 'pi');
    expr = expr.replace(/\\cdot/g, '*');
    expr = expr.replace(/\\left|\\right/g, '');
    expr = expr.replace(/\{/g, '(').replace(/\}/g, ')');
    return expr;
}

function numericD(fn) {
    const e = 1e-5;
    return (x) => (fn(x + e) - fn(x - e)) / (2 * e);
}

function buildModelFromLatex(latexStr) {
    const mathStr = latexToMathJs(latexStr);
    const compiled = math.compile(mathStr);
    const testVal = compiled.evaluate({ t: 1 });
    if (typeof testVal !== 'number' || isNaN(testVal)) {
        throw new Error("Fórmula inválida");
    }

    const fn = (tv) => {
        try { return compiled.evaluate({ t: tv }); } catch { return NaN; }
    };

    let d1Fn = numericD(fn);
    let d2Fn = numericD(d1Fn);
    let d1Tex = "";
    let d2Tex = "";

    try {
        const d1Node = math.simplify(math.derivative(mathStr, 't'));
        const d2Node = math.simplify(math.derivative(d1Node, 't'));
        const c1 = d1Node.compile();
        const c2 = d2Node.compile();
        const v1 = c1.evaluate({ t: 1 });
        const v2 = c2.evaluate({ t: 1 });
        if (typeof v1 === 'number' && typeof v2 === 'number' && isFinite(v1) && isFinite(v2)) {
            d1Fn = (x) => c1.evaluate({ t: x });
            d2Fn = (x) => c2.evaluate({ t: x });
            d1Tex = d1Node.toTex();
            d2Tex = d2Node.toTex();
        }
    } catch (e) { /* respaldo numérico */ }

    return { fn, d1Fn, d2Fn, d1Tex, d2Tex };
}

function fmtNum(n, dec = 2) {
    if (!isFinite(n)) return "—";
    return Number.isInteger(n) || Math.abs(n - Math.round(n)) < 1e-6
        ? Math.round(n).toString()
        : n.toFixed(dec);
}

function analizarModeloGlobal(latexStr) {
    const m = buildModelFromLatex(latexStr);
    mainFormulaLatex = latexStr;
    mainFn = m.fn;
    mainD1Fn = m.d1Fn;
    mainD2Fn = m.d2Fn;
    mainD1Tex = m.d1Tex || "\\dfrac{dH}{dt}";
    mainD2Tex = m.d2Tex || "\\dfrac{d^2H}{dt^2}";

    const h0 = mainFn(0);
    const tMaxSearch = MODELO_CONFIG.tMaxSimulacion;

    // Buscar t donde H(t) = 0 (bisección)
    let tStop = null;
    let prev = mainFn(0);
    for (let t = 0.01; t <= tMaxSearch; t += 0.01) {
        const cur = mainFn(t);
        if (isFinite(prev) && isFinite(cur) && prev > 0 && cur <= 0) {
            let lo = t - 0.01, hi = t;
            for (let k = 0; k < 45; k++) {
                const mid = (lo + hi) / 2;
                if (mainFn(mid) > 0) lo = mid; else hi = mid;
            }
            tStop = (lo + hi) / 2;
            break;
        }
        prev = cur;
    }

    // Buscar punto crítico H'(t) = 0
    let tCrit = null;
    if (Math.abs(mainD1Fn(0)) < 1e-5) {
        tCrit = 0;
    } else {
        let p = mainD1Fn(0);
        for (let t = 0.01; t <= tMaxSearch; t += 0.01) {
            const c = mainD1Fn(t);
            if (isFinite(p) && isFinite(c) && p * c < 0) {
                let lo = t - 0.01, hi = t;
                for (let k = 0; k < 45; k++) {
                    const mid = (lo + hi) / 2;
                    if (mainD1Fn(lo) * mainD1Fn(mid) <= 0) hi = mid; else lo = mid;
                }
                tCrit = (lo + hi) / 2;
                break;
            }
            p = c;
        }
    }

    const tSample = MODELO_CONFIG.tMuestra;
    const hSample = mainFn(tSample);
    const d1Sample = mainD1Fn(tSample);
    const d1Stop = tStop !== null ? mainD1Fn(tStop) : NaN;
    const d2Sample = mainD2Fn(tSample);

    modeloStats = {
        h0,
        tStop,
        tSample,
        hSample,
        d1Sample,
        d1Stop,
        d2Sample,
        tCrit,
        hCrit: tCrit !== null ? mainFn(tCrit) : h0
    };

    actualizarTextosGlobales();
}

function renderTexTo(el, tex, displayMode = false) {
    if (!el) return;
    if (window.katex) {
        try {
            katex.render(tex, el, { throwOnError: false, displayMode });
            return;
        } catch (e) { /* fallback */ }
    }
    el.textContent = tex;
}

function actualizarTextosGlobales() {
    const F = mainFormulaLatex;
    const D1 = mainD1Tex;
    const D2 = mainD2Tex;
    const s = modeloStats;

    const tStopStr = s.tStop !== null ? fmtNum(s.tStop) : "no llega a 0";
    const tSampleStr = fmtNum(s.tSample);
    const hSampleStr = fmtNum(s.hSample);
    const d1SampleStr = fmtNum(s.d1Sample);
    const d1StopStr = s.tStop !== null ? fmtNum(s.d1Stop) : "—";
    const d2Str = fmtNum(s.d2Sample);

    // 1. Valores numéricos simples en HTML
    document.querySelectorAll('[data-val="t_sample"]').forEach(el => el.textContent = tSampleStr);

    // 2. Fórmulas dinámicas en cada diapositiva
    document.querySelectorAll('[data-formula]').forEach(el => {
        const key = el.getAttribute('data-formula');
        if (key === 'H_inline') renderTexTo(el, `H(t) = ${F}`, false);
        if (key === 'H_block') renderTexTo(el, `H(t) = ${F}`, true);
        if (key === 'cover_model') {
            renderTexTo(el, `H(t) = ${F} \\qquad H'(t) = \\lim_{\\Delta t \\to 0} \\frac{H(t+\\Delta t) - H(t)}{\\Delta t}`, true);
        }
        if (key === 'sol_step1') {
            const resTex = s.tStop !== null ? `t = ${tStopStr}\\text{ min}` : `H(t) > 0`;
            renderTexTo(el, `${F} = 0 \\;\\Rightarrow\\; ${resTex}`, true);
        }
        if (key === 'sol_step2') {
            renderTexTo(el, `H'(t) = ${D1} \\;\\Rightarrow\\; H'(${tSampleStr}) = ${d1SampleStr}\\ \\tfrac{\\text{lpm}}{\\text{min}}`, true);
        }
        if (key === 'sol_step3') {
            const tex = s.tStop !== null
                ? `H'(${tStopStr}) = ${d1StopStr}\\ \\tfrac{\\text{lpm}}{\\text{min}}`
                : `H'(t) = ${D1}`;
            renderTexTo(el, tex, true);
        }
        if (key === 'sol_step4') {
            const cmp = s.d2Sample < -1e-6 ? "< 0" : (s.d2Sample > 1e-6 ? "> 0" : "= 0");
            renderTexTo(el, `H''(t) = ${D2} \\quad (${d2Str} ${cmp})`, true);
        }
        if (key === 'conclusion_box') {
            const part1 = s.tStop !== null ? `H(${tStopStr})=0, \\qquad H'(${tStopStr}) = ${d1StopStr},` : `H(0)=${fmtNum(s.h0)},`;
            const cmp = s.d2Sample < -1e-6 ? "< 0" : (s.d2Sample > 1e-6 ? "> 0" : "= 0");
            renderTexTo(el, `${part1} \\qquad H''(${tSampleStr}) = ${d2Str} ${cmp}`, true);
        }
    });

    // 3. Notas y píldoras de la diapositiva 7 (Solución)
    const note2 = document.getElementById('sol_step2_note');
    if (note2) note2.textContent = `A los ${tSampleStr} min, H(${tSampleStr}) = ${hSampleStr} lpm.`;

    const note3 = document.getElementById('sol_step3_note');
    if (note3) {
        if (s.tStop !== null && Math.abs(s.d1Sample) > 1e-6) {
            const ratio = Math.abs(s.d1Stop / s.d1Sample);
            note3.textContent = `La caída es ${fmtNum(ratio, 1)} veces la rapidez registrada a los ${tSampleStr} min.`;
        } else {
            note3.textContent = "Rapidez instantánea en el instante de paro cardíaco.";
        }
    }

    const note4 = document.getElementById('sol_step4_note');
    if (note4) {
        if (s.d2Sample < -1e-6) note4.innerHTML = "Como $H''(t) < 0$, la caída se <b>acelera</b>.";
        else if (s.d2Sample > 1e-6) note4.innerHTML = "Como $H''(t) > 0$, la caída se <b>frena</b> (desacelera).";
        else note4.innerHTML = "Como $H''(t) = 0$, la caída ocurre a <b>velocidad constante</b>.";
    }

    const p1 = document.getElementById('pill_t_stop');
    const p2 = document.getElementById('pill_d_sample');
    const p3 = document.getElementById('pill_d_stop');
    const p4 = document.getElementById('pill_d2');
    if (p1) p1.textContent = s.tStop !== null ? `t = ${tStopStr} min` : "Sin paro en rango";
    if (p2) p2.textContent = `H′(${tSampleStr}) = ${d1SampleStr}`;
    if (p3) p3.textContent = s.tStop !== null ? `H′(${tStopStr}) = ${d1StopStr}` : `H′(0) = ${fmtNum(mainD1Fn(0))}`;
    if (p4) {
        const estado = s.d2Sample < -1e-6 ? "acelera" : (s.d2Sample > 1e-6 ? "se frena" : "constante");
        p4.textContent = `H″ = ${d2Str} (${estado})`;
    }

    // 4. Diapositiva 8 (Relación con el cálculo)
    const relD2 = document.getElementById('rel_d2_desc');
    if (relD2) {
        relD2.textContent = s.d2Sample < -1e-6
            ? "Al ser negativa, el corazón empeora cada vez más rápido. Los médicos lo usan para decidir cuánto tiempo hay para intervenir."
            : "Indica si el deterioro cardíaco se está acelerando (H″ < 0) o estabilizando (H″ > 0).";
    }
    const relCrit = document.getElementById('rel_crit_desc');
    if (relCrit) {
        relCrit.textContent = s.tCrit !== null
            ? `Ocurre en t = ${fmtNum(s.tCrit)} min: ahí la frecuencia alcanza ${fmtNum(s.hCrit)} lpm.`
            : `En t = 0 la frecuencia inicial es de ${fmtNum(s.h0)} lpm antes de iniciar la falla.`;
    }

    // 5. Badge de ECG y Conclusión
    const badgeModel = document.getElementById('deathBadgeModel');
    if (badgeModel) {
        badgeModel.textContent = s.tStop !== null
            ? `Modelo: H(${tStopStr}) = 0 lpm · H′(${tStopStr}) = ${d1StopStr} lpm/min`
            : `Modelo: H(t) = ${F}`;
    }

    const concl = document.getElementById('conclusionSummaryText');
    if (concl) {
        const estadoTxt = s.d2Sample < -1e-6 ? "se acelera" : (s.d2Sample > 1e-6 ? "se frena" : "es constante");
        concl.textContent = s.tStop !== null
            ? `Con H(t) = ${F}, la derivada nos dijo cuándo se detiene el corazón (${tStopStr} min), con qué rapidez cae (${d1SampleStr} y ${d1StopStr} lpm/min) y que el deterioro ${estadoTxt}. Desde Ramanujan hasta los monitores modernos, el cálculo traduce cada latido en conocimiento preciso.`
            : `Con H(t) = ${F}, el cálculo diferencial permite medir en cada instante la rapidez de cambio H′(t) y la aceleración H″(t) del ritmo cardíaco.`;
    }

    // 6. Actualizar consultas del buscador superior
    slideQueries[3] = `monitoreo cardíaco H(t) = ${F} ramanujan 1920`;
    slideQueries[5] = `planteamiento: frecuencia cardíaca H(t) = ${F} falla cardíaca`;
    slideQueries[6] = `solución: cuándo se detiene el corazón y H′(t) = ${D1}`;

    // Re-renderizar KaTeX en textos nuevos con $...$
    if (window.renderMathInElement) {
        renderMathInElement(document.body, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false }
            ],
            throwOnError: false
        });
    }
}

// ============================================================================
// 2. NAVEGACIÓN Y TARJETA 3D FLOTANTE
// ============================================================================
const slideQueries = [
    "Srinivasa Ramanujan y el Cálculo en el Funcionamiento del Corazón",
    "srinivasa ramanujan biografía india 1887",
    "srinivasa ramanujan cambridge funciones asintóticas",
    "monitoreo cardíaco H(t) ramanujan 1920",
    "el cálculo en el funcionamiento del corazón",
    "planteamiento: frecuencia cardíaca falla cardíaca",
    "solución: cuándo se detiene el corazón y su derivada",
    "relación con el cálculo diferencial: derivada y segunda derivada",
    "comportamiento de H(t) y H′(t) en conjunto",
    "conclusión cálculo diferencial medicina"
];

const slideTitles = [
    "1. Buscador Google (Acatlán Search)",
    "2. Ramanujan: [Imagen] → [Texto]",
    "3. Cambridge: [Texto] → [Imagen] (Giro 3D)",
    "4. Monitor ECG guiado por H(t) → Paro cardíaco",
    "5. Portada: El Cálculo en el Corazón",
    "6. Planteamiento del problema",
    "7. Solución con derivadas",
    "8. Relación con el cálculo diferencial",
    "9. H(t) y H′(t) en conjunto",
    "10. Conclusión final"
];

const narrativeStage = document.getElementById('narrativeStage');
const floatingPortraitWrapper = document.getElementById('floatingPortraitWrapper');
const flipCardInner = document.getElementById('flipCardInner');
const portraitBack = document.getElementById('portraitBack');
const deathBadge = document.getElementById('deathBadge');
const ecgCanvas = document.getElementById('ecgCanvas');

function updateSlides() {
    slides.forEach((slide, idx) => {
        if (idx === currentSlide) {
            slide.classList.add('slide-active', 'opacity-100', 'pointer-events-auto');
            slide.classList.remove('opacity-0', 'pointer-events-none');
        } else {
            slide.classList.remove('slide-active', 'opacity-100', 'pointer-events-auto');
            slide.classList.add('opacity-0', 'pointer-events-none');
        }
    });

    const miniSearch = document.getElementById('miniSearchContainer');
    if (currentSlide === 0) {
        miniSearch.classList.add('opacity-0', 'pointer-events-none');
    } else {
        miniSearch.classList.remove('opacity-0', 'pointer-events-none');
        document.getElementById('headerQueryText').textContent = slideQueries[currentSlide] || "";
    }
    document.getElementById('slideIndicator').textContent = `${currentSlide + 1} / ${slides.length}`;

    if (currentSlide === ECG_SLIDE) {
        setDarkDramaticTheme(true);
    } else {
        setDarkDramaticTheme(false);
        stopEcgSequence();
    }

    updateNarrativePortrait(currentSlide);

    if (currentSlide !== GRAPH_SLIDE && playAnimId) togglePlay();

    if (currentSlide === GRAPH_SLIDE) {
        setTimeout(() => {
            resizeCalculusCanvas();
            renderLatexDisplay();
        }, 60);
    }

    if (window.lucide) lucide.createIcons();
}

function updateNarrativePortrait(slideIdx) {
    // Limpiar clases de posición previas para que la transición CSS funcione siempre
    floatingPortraitWrapper.classList.remove('portrait-pos-left', 'portrait-pos-right', 'portrait-pos-center');

    if (slideIdx === 1) {
        narrativeStage.classList.remove('opacity-0');
        ecgCanvas.classList.add('opacity-0');
        deathBadge.classList.add('opacity-0', 'translate-y-4');
        portraitBack.classList.remove('neon-red-box');
        flipCardInner.classList.remove('is-flipped');
        floatingPortraitWrapper.classList.add('portrait-pos-left');
    } else if (slideIdx === 2) {
        narrativeStage.classList.remove('opacity-0');
        ecgCanvas.classList.add('opacity-0');
        deathBadge.classList.add('opacity-0', 'translate-y-4');
        portraitBack.classList.remove('neon-red-box');
        flipCardInner.classList.add('is-flipped');
        floatingPortraitWrapper.classList.add('portrait-pos-right');
    } else if (slideIdx === ECG_SLIDE) {
        narrativeStage.classList.remove('opacity-0');
        ecgCanvas.classList.remove('opacity-0');
        flipCardInner.classList.add('is-flipped');
        floatingPortraitWrapper.classList.add('portrait-pos-center');
        startEcgSequence();
    } else {
        narrativeStage.classList.add('opacity-0');
        ecgCanvas.classList.add('opacity-0');
        deathBadge.classList.add('opacity-0', 'translate-y-4');
        floatingPortraitWrapper.classList.add('portrait-pos-center');
    }
}

function setDarkDramaticTheme(isDark) {
    const body = document.getElementById('appBody');
    const header = document.getElementById('topHeader');
    const footer = document.getElementById('bottomFooter');
    const searchBox = document.getElementById('headerSearchBox');
    const queryText = document.getElementById('headerQueryText');
    const indicator = document.getElementById('slideIndicator');

    const toggle = (el, on, off) => {
        el.classList.remove(...(isDark ? off : on));
        el.classList.add(...(isDark ? on : off));
    };

    toggle(body, ['bg-black', 'text-white'], ['bg-white', 'text-[#202124]']);
    toggle(header, ['bg-black/90', 'border-zinc-800'], ['bg-white', 'border-gray-200']);
    toggle(footer, ['bg-zinc-950', 'border-zinc-800', 'text-zinc-400'], ['bg-[#f2f2f2]', 'border-gray-200', 'text-gray-600']);
    toggle(searchBox, ['bg-zinc-900', 'border-zinc-700'], ['bg-white', 'border-gray-200']);
    toggle(queryText, ['text-zinc-200'], ['text-gray-800']);
    toggle(indicator, ['bg-zinc-900', 'text-zinc-300', 'border-zinc-700'], ['bg-gray-100', 'text-gray-700', 'border-gray-200']);
}

function nextSlide() { if (currentSlide < slides.length - 1) { currentSlide++; updateSlides(); } }
function prevSlide() { if (currentSlide > 0) { currentSlide--; updateSlides(); } }
function goToSlide(idx) {
    if (idx >= 0 && idx < slides.length) { currentSlide = idx; updateSlides(); closeOverview(); }
}

// ============================================================================
// 3. ECG GUIADO DINÁMICAMENTE POR LA VARIABLE DE FÓRMULA
// ============================================================================
let ecgAnimId = null;

function heartbeatWaveFunction(phase) {
    let y = 0;
    y += 14 * Math.exp(-Math.pow((phase - 0.18) / 0.035, 2));
    y -= 12 * Math.exp(-Math.pow((phase - 0.30) / 0.012, 2));
    y += 95 * Math.exp(-Math.pow((phase - 0.33) / 0.014, 2));
    y -= 28 * Math.exp(-Math.pow((phase - 0.36) / 0.014, 2));
    y += 22 * Math.exp(-Math.pow((phase - 0.58) / 0.055, 2));
    return y;
}

function startEcgSequence() {
    stopEcgSequence();

    ecgCanvas.width = window.innerWidth;
    ecgCanvas.height = window.innerHeight;
    const ctx = ecgCanvas.getContext('2d');

    const tFlat = modeloStats.tStop !== null ? modeloStats.tStop : 6;
    const hInitial = Math.max(1, modeloStats.h0 || 72);

    const startTime = performance.now();
    let lastTime = startTime;
    let phaseAcc = 0;
    let points = [];

    const banner = document.getElementById('ecgStatusBanner');
    const pulseDot = document.getElementById('ecgPulseDot');
    const statusText = document.getElementById('ecgStatusText');

    banner.className = "px-4 py-1.5 rounded-full bg-red-950/80 border border-red-500/50 text-red-200 font-mono text-xs flex items-center gap-2 transition-all duration-500";
    pulseDot.className = "w-2.5 h-2.5 rounded-full bg-red-500 animate-ping";

    deathBadge.classList.add('opacity-0', 'translate-y-4');
    portraitBack.classList.remove('neon-red-box');

    let flatlineTriggered = false;
    const w = ecgCanvas.width;
    const h = ecgCanvas.height;
    const centerY = h * 0.5;
    const pxPerSec = w / (tFlat + 1.6);

    function animateEcg(now) {
        const elapsed = (now - startTime) / 1000;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const tMin = Math.min(elapsed, tFlat);
        const H = Math.max(0, mainFn(tMin));
        const dH = mainD1Fn(tMin);
        const isFlatline = elapsed >= tFlat && modeloStats.tStop !== null;

        const beatFreq = 0.25 + 1.2 * (H / hInitial);
        phaseAcc += dt * beatFreq;
        const phase = phaseAcc % 1;
        const amp = isFlatline ? 0 : Math.min(1, H / 18);
        const signalY = heartbeatWaveFunction(phase) * amp;

        const scanX = Math.min(w, elapsed * pxPerSec);
        if (points.length === 0 || scanX > points[points.length - 1].x) {
            points.push({ x: scanX, y: centerY - signalY });
        }

        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = isFlatline ? 'rgba(255, 23, 68, 0.12)' : 'rgba(220, 38, 38, 0.08)';
        ctx.lineWidth = 1;
        const gridStep = 40;
        for (let gx = 0; gx < w; gx += gridStep) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
        for (let gy = 0; gy < h; gy += gridStep) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

        ctx.beginPath();
        ctx.lineWidth = isFlatline ? 4 : 3;
        ctx.strokeStyle = isFlatline ? '#ff1744' : '#ef4444';
        ctx.shadowColor = isFlatline ? '#ff1744' : 'rgba(239, 68, 68, 0.6)';
        ctx.shadowBlur = isFlatline ? 22 : 10;
        for (let i = 0; i < points.length; i++) {
            const pt = points[i];
            if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        if (points.length > 0) {
            const last = points[points.length - 1];
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(last.x, last.y, isFlatline ? 4.5 : 3.5, 0, Math.PI * 2);
            ctx.fill();
        }

        if (!isFlatline) {
            statusText.textContent = `MONITOR · t = ${tMin.toFixed(1)} min · H = ${H.toFixed(0)} lpm · H′ = ${dH.toFixed(1)} lpm/min`;
        }

        if (isFlatline && !flatlineTriggered) {
            flatlineTriggered = true;
            portraitBack.classList.add('neon-red-box');
            deathBadge.classList.remove('opacity-0', 'translate-y-4');
            banner.className = "px-4 py-1.5 rounded-full bg-black border border-[#ff1744] neon-red-box neon-red-text font-mono text-xs flex items-center gap-2 transition-all duration-500";
            pulseDot.className = "w-2.5 h-2.5 rounded-full bg-[#ff1744]";
            statusText.textContent = `ASISTOLIA · t = ${fmtNum(tFlat)} min · H(${fmtNum(tFlat)}) = 0 lpm · H′(${fmtNum(tFlat)}) = ${fmtNum(dH)} lpm/min`;
        }

        ecgAnimId = requestAnimationFrame(animateEcg);
    }

    ecgAnimId = requestAnimationFrame(animateEcg);
}

function stopEcgSequence() {
    if (ecgAnimId) { cancelAnimationFrame(ecgAnimId); ecgAnimId = null; }
}

// ============================================================================
// 4. GRAFICADOR INTERACTIVO (SLIDE 9)
// ============================================================================
function setLatexPreset(newLatex) {
    document.getElementById('latexInput').value = newLatex;
    applyLatexVariable();
}

function resetToMainFormula() {
    setLatexPreset(mainFormulaLatex);
}

function syncFormulaGlobally() {
    const inputVal = document.getElementById('latexInput').value.trim();
    const errEl = document.getElementById('latexErrorMsg');
    try {
        analizarModeloGlobal(inputVal);
        applyLatexVariable();
        errEl.classList.add('hidden');
    } catch (e) {
        errEl.classList.remove('hidden');
    }
}

function applyLatexVariable() {
    const inputEl = document.getElementById('latexInput');
    const inputVal = inputEl.value.trim();
    const errEl = document.getElementById('latexErrorMsg');
    if (!inputVal) return;

    try {
        const m = buildModelFromLatex(inputVal);
        latexFunction = inputVal;
        compiledMathFn = m.fn;
        derivFn = m.d1Fn;
        deriv2Fn = m.d2Fn;
        derivTex = m.d1Tex;
        deriv2Tex = m.d2Tex;

        errEl.classList.add('hidden');
        renderLatexDisplay();
        updateCalculusGraph();
    } catch (e) {
        errEl.classList.remove('hidden');
    }
}

function renderLatexDisplay() {
    if (!window.katex) return;
    const put = (id, tex, plain) => {
        const el = document.getElementById(id);
        if (!el) return;
        try { katex.render(tex, el, { throwOnError: false }); } catch { el.textContent = plain; }
    };
    put('renderedLatexDisplay', `H(t) = ${latexFunction}`, `H(t) = ${latexFunction}`);
    put('renderedDerivDisplay', derivTex ? `H'(t) = ${derivTex}` : `H'(t) \\approx \\dfrac{\\Delta H}{\\Delta t}`, "H'(t)");
    put('renderedDeriv2Display', deriv2Tex ? `H''(t) = ${deriv2Tex}` : `H''(t)`, "H''(t)");
}

const calcCanvas = document.getElementById('calculusCanvas');
const calcCtx = calcCanvas.getContext('2d');
let calcW = 0, calcH = 0;
let playAnimId = null;

function resizeCalculusCanvas() {
    if (!calcCanvas || !calcCanvas.parentElement) return;
    const rect = calcCanvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    calcW = rect.width;
    calcH = rect.height;
    calcCanvas.width = Math.round(calcW * dpr);
    calcCanvas.height = Math.round(calcH * dpr);
    calcCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updateCalculusGraph();
}

function niceStep(raw) {
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / pow;
    return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * pow;
}

function sampleRange(fn, x0, x1) {
    let mn = 0, mx = 0;
    for (let i = 0; i <= 200; i++) {
        const v = fn(x0 + (i / 200) * (x1 - x0));
        if (isFinite(v)) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
    }
    if (mx - mn < 1e-9) mx = mn + 1;
    const pad = (mx - mn) * 0.12;
    return [mn - (mn < 0 ? pad : 0), mx + (mx > 0 ? pad : 0)];
}

function updateCalculusGraph() {
    const w = calcW, h = calcH;
    if (!w || !h || !derivFn) return;

    const slider = document.getElementById('rangeX0');
    const maxRange = modeloStats.tStop !== null ? Math.max(6, Math.ceil(modeloStats.tStop + 1)) : 7;
    slider.max = maxRange;

    const t0 = parseFloat(slider.value);
    document.getElementById('lblX0').textContent = t0.toFixed(2);

    const ctx = calcCtx;
    ctx.clearRect(0, 0, w, h);

    const X_MIN = -0.4, X_MAX = maxRange, T_END = maxRange;
    const L = 54, R = 16, TOP = 12, BOT = 28, GAP = 30;
    const plotW = w - L - R;
    const avail = h - TOP - BOT - GAP;
    const h1 = avail * 0.55, h2 = avail - h1;
    const P1 = { y0: TOP, y1: TOP + h1 };
    const P2 = { y0: TOP + h1 + GAP, y1: TOP + h1 + GAP + h2 };

    const [a1, b1] = sampleRange(compiledMathFn, 0, T_END);
    const [a2, b2] = sampleRange(derivFn, 0, T_END);

    const px = (x) => L + ((x - X_MIN) / (X_MAX - X_MIN)) * plotW;
    const py1 = (y) => P1.y1 - ((y - a1) / (b1 - a1)) * (P1.y1 - P1.y0);
    const py2 = (y) => P2.y1 - ((y - a2) / (b2 - a2)) * (P2.y1 - P2.y0);

    ctx.font = '11px "Roboto Mono", monospace';

    function drawGrid(P, py, a, b, unitLabel, color) {
        ctx.fillStyle = '#fcfcfd';
        ctx.fillRect(L, P.y0, plotW, P.y1 - P.y0);
        ctx.strokeStyle = '#eef0f2';
        ctx.lineWidth = 1;
        for (let gx = 0; gx <= T_END; gx++) {
            ctx.beginPath(); ctx.moveTo(px(gx), P.y0); ctx.lineTo(px(gx), P.y1); ctx.stroke();
        }
        const step = niceStep((b - a) / 4);
        ctx.fillStyle = '#80868b';
        ctx.textAlign = 'right';
        for (let gy = Math.ceil(a / step) * step; gy <= b + 1e-9; gy += step) {
            ctx.strokeStyle = '#eef0f2';
            ctx.beginPath(); ctx.moveTo(L, py(gy)); ctx.lineTo(L + plotW, py(gy)); ctx.stroke();
            ctx.fillText(Math.abs(gy) < 1e-9 ? '0' : (+gy.toFixed(2)).toString(), L - 6, py(gy) + 4);
        }
        ctx.textAlign = 'left';
        ctx.strokeStyle = '#9aa0a6';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(L, py(0)); ctx.lineTo(L + plotW, py(0)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(px(0), P.y0); ctx.lineTo(px(0), P.y1); ctx.stroke();
        ctx.strokeStyle = '#dadce0';
        ctx.lineWidth = 1;
        ctx.strokeRect(L, P.y0, plotW, P.y1 - P.y0);
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.fillStyle = color;
        ctx.fillText(unitLabel, L + 8, P.y0 + 16);
        ctx.font = '11px "Roboto Mono", monospace';
    }

    drawGrid(P1, py1, a1, b1, 'H(t)  ·  frecuencia (lpm)', '#4285F4');
    drawGrid(P2, py2, a2, b2, "H′(t)  ·  velocidad de cambio (lpm/min)", '#EA4335');

    ctx.fillStyle = '#80868b';
    ctx.textAlign = 'center';
    for (let gx = 0; gx <= T_END; gx++) ctx.fillText(gx, px(gx), P2.y1 + 15);
    ctx.textAlign = 'right';
    ctx.fillText('t (min)', L + plotW, P2.y1 + 15);
    ctx.textAlign = 'left';

    function clipTo(P, fn) {
        ctx.save();
        ctx.beginPath(); ctx.rect(L, P.y0, plotW, P.y1 - P.y0); ctx.clip();
        fn();
        ctx.restore();
    }

    function curvePath(fn, py) {
        ctx.beginPath();
        let started = false;
        for (let x = 0; x <= T_END + 1e-9; x += 0.03) {
            const v = fn(x);
            if (isFinite(v)) {
                if (!started) { ctx.moveTo(px(x), py(v)); started = true; } else ctx.lineTo(px(x), py(v));
            } else started = false;
        }
    }

    function fillBetween(fn, py, P, colorPos, colorNeg) {
        const zero = py(0);
        const path = () => {
            ctx.beginPath();
            ctx.moveTo(px(0), zero);
            for (let x = 0; x <= T_END + 1e-9; x += 0.03) {
                const v = fn(x);
                ctx.lineTo(px(x), isFinite(v) ? py(v) : zero);
            }
            ctx.lineTo(px(T_END), zero);
            ctx.closePath();
        };
        if (colorPos) {
            ctx.save(); ctx.beginPath(); ctx.rect(L, P.y0, plotW, Math.max(0, zero - P.y0)); ctx.clip();
            path(); ctx.fillStyle = colorPos; ctx.fill(); ctx.restore();
        }
        if (colorNeg) {
            ctx.save(); ctx.beginPath(); ctx.rect(L, zero, plotW, Math.max(0, P.y1 - zero)); ctx.clip();
            path(); ctx.fillStyle = colorNeg; ctx.fill(); ctx.restore();
        }
    }

    fillBetween(compiledMathFn, py1, P1, 'rgba(66,133,244,0.10)', 'rgba(234,67,53,0.10)');
    fillBetween(derivFn, py2, P2, 'rgba(52,168,83,0.16)', 'rgba(234,67,53,0.16)');

    // Raíz H = 0
    let root = null;
    {
        let prev = compiledMathFn(0);
        for (let x = 0.01; x <= T_END; x += 0.01) {
            const cur = compiledMathFn(x);
            if (isFinite(prev) && isFinite(cur) && prev > 0 && cur <= 0) {
                let lo = x - 0.01, hi = x;
                for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (compiledMathFn(m) > 0) lo = m; else hi = m; }
                root = (lo + hi) / 2; break;
            }
            prev = cur;
        }
    }

    // Puntos críticos H' = 0
    const crits = [];
    if (Math.abs(derivFn(0)) < 1e-6) crits.push(0);
    {
        let prev = derivFn(0);
        for (let x = 0.01; x <= T_END; x += 0.01) {
            const cur = derivFn(x);
            if (isFinite(prev) && isFinite(cur) && prev * cur < 0) {
                let lo = x - 0.01, hi = x;
                for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (derivFn(lo) * derivFn(m) <= 0) hi = m; else lo = m; }
                crits.push((lo + hi) / 2);
            }
            prev = cur;
        }
    }

    if (root !== null) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = 'rgba(234,67,53,0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(px(root), P1.y0); ctx.lineTo(px(root), P2.y1); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#EA4335';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.fillText(`H = 0  (t ≈ ${root.toFixed(2)})`, px(root) + 6, P1.y1 - 8);
        const dr = derivFn(root);
        if (isFinite(dr)) {
            ctx.beginPath(); ctx.arc(px(root), py2(dr), 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillText(`H′ = ${dr.toFixed(1)}`, px(root) - 70, py2(dr) - 8);
        }
        ctx.font = '11px "Roboto Mono", monospace';
    }

    crits.forEach(tc => {
        const hv = compiledMathFn(tc);
        const d2 = deriv2Fn(tc);
        if (!isFinite(hv)) return;
        ctx.beginPath(); ctx.arc(px(tc), py1(hv), 6, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.strokeStyle = '#34A853'; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.fillStyle = '#188038';
        ctx.font = 'bold 11px Inter, sans-serif';
        const kind = d2 < 0 ? 'máximo' : (d2 > 0 ? 'mínimo' : 'crítico');
        ctx.fillText(`H′ = 0 · ${kind} (${hv.toFixed(0)} lpm)`, px(tc) + 10, py1(hv) + 16);
        ctx.font = '11px "Roboto Mono", monospace';
        ctx.beginPath(); ctx.arc(px(tc), py2(0), 5, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.strokeStyle = '#34A853'; ctx.lineWidth = 2.2; ctx.stroke();
    });

    clipTo(P1, () => { curvePath(compiledMathFn, py1); ctx.strokeStyle = '#4285F4'; ctx.lineWidth = 3.2; ctx.stroke(); });
    clipTo(P2, () => { curvePath(derivFn, py2); ctx.strokeStyle = '#EA4335'; ctx.lineWidth = 3.2; ctx.stroke(); });

    // Cursor en t0
    const y0 = compiledMathFn(t0);
    const d0 = derivFn(t0);
    const dd0 = deriv2Fn(t0);

    ctx.save();
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = 'rgba(52,168,83,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(px(t0), P1.y0); ctx.lineTo(px(t0), P2.y1); ctx.stroke();
    ctx.restore();

    if (isFinite(y0) && isFinite(d0)) {
        clipTo(P1, () => {
            const span = 1.3;
            ctx.strokeStyle = '#34A853';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(px(t0 - span), py1(y0 - d0 * span));
            ctx.lineTo(px(t0 + span), py1(y0 + d0 * span));
            ctx.stroke();
        });
        ctx.beginPath(); ctx.arc(px(t0), py1(y0), 6.5, 0, Math.PI * 2);
        ctx.fillStyle = '#4285F4'; ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
    if (isFinite(d0)) {
        ctx.beginPath(); ctx.arc(px(t0), py2(d0), 6.5, 0, Math.PI * 2);
        ctx.fillStyle = '#EA4335'; ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }

    document.getElementById('outH').textContent = isFinite(y0) ? y0.toFixed(2) + ' lpm' : 'Indef.';
    document.getElementById('outTangent').textContent = isFinite(d0) ? d0.toFixed(2) + ' lpm/min' : 'Indef.';
    document.getElementById('outSecond').textContent = isFinite(dd0) ? dd0.toFixed(2) + ' lpm/min²' : 'Indef.';

    const trend = document.getElementById('outTrend');
    if (isFinite(d0) && isFinite(dd0)) {
        const dir = d0 < -1e-6 ? '<b class="text-[#EA4335]">decrece</b> (H′ &lt; 0)' : (d0 > 1e-6 ? '<b class="text-[#34A853]">crece</b> (H′ &gt; 0)' : '<b>punto crítico</b> (H′ = 0)');
        let acc;
        if (d0 < -1e-6) acc = dd0 < -1e-3 ? 'y la caída se <b class="text-[#EA4335]">acelera</b> (H″ &lt; 0).' : (dd0 > 1e-3 ? 'pero la caída se <b class="text-[#34A853]">frena</b> (H″ &gt; 0).' : 'a ritmo constante (H″ = 0).');
        else acc = dd0 < -1e-3 ? 'con concavidad hacia abajo (H″ &lt; 0).' : (dd0 > 1e-3 ? 'con concavidad hacia arriba (H″ &gt; 0).' : '');
        trend.innerHTML = `En t₀ la frecuencia ${dir} ${acc}`;
    } else trend.textContent = '';
}

function setPlayUI(label, icon) {
    document.getElementById('playText').textContent = label;
    document.getElementById('playIcon').setAttribute('data-lucide', icon);
    if (window.lucide) lucide.createIcons();
}

function togglePlay() {
    const slider = document.getElementById('rangeX0');
    const endT = modeloStats.tStop !== null ? modeloStats.tStop : 6;
    if (playAnimId) {
        cancelAnimationFrame(playAnimId);
        playAnimId = null;
        setPlayUI('Reproducir la caída', 'play');
        return;
    }
    let from = parseFloat(slider.value);
    if (from >= endT - 0.05) from = 0;
    const start = performance.now();
    setPlayUI('Pausar', 'pause');

    function step(now) {
        const t = from + (now - start) / 1000;
        if (t >= endT) {
            slider.value = endT;
            updateCalculusGraph();
            playAnimId = null;
            setPlayUI('Repetir caída', 'rotate-ccw');
            return;
        }
        slider.value = t;
        updateCalculusGraph();
        playAnimId = requestAnimationFrame(step);
    }
    playAnimId = requestAnimationFrame(step);
}

// ============================================================================
// 5. PANTALLA COMPLETA, ÍNDICE Y TECLADO
// ============================================================================
const btnFullscreen = document.getElementById('btnFullscreen');
const fullscreenIcon = document.getElementById('fullscreenIcon');
btnFullscreen.addEventListener('click', toggleFullscreen);

function toggleFullscreen() {
    const isNativeFs = document.fullscreenElement || document.webkitFullscreenElement;
    const isPseudoFs = document.body.classList.contains('pseudo-fullscreen');

    if (!isNativeFs && !isPseudoFs) {
        const docEl = document.documentElement;
        if (docEl.requestFullscreen) {
            docEl.requestFullscreen().catch(() => {
                document.body.classList.add('pseudo-fullscreen');
                updateFullscreenIcon(true);
            });
        } else {
            document.body.classList.add('pseudo-fullscreen');
            updateFullscreenIcon(true);
        }
    } else {
        if (isNativeFs && document.exitFullscreen) document.exitFullscreen().catch(() => { });
        document.body.classList.remove('pseudo-fullscreen');
        updateFullscreenIcon(false);
    }
}

function updateFullscreenIcon(isFs) {
    fullscreenIcon.setAttribute('data-lucide', isFs ? 'minimize' : 'maximize');
    if (window.lucide) lucide.createIcons();
    if (currentSlide === GRAPH_SLIDE) setTimeout(resizeCalculusCanvas, 100);
    if (currentSlide === ECG_SLIDE) setTimeout(startEcgSequence, 150);
}

document.addEventListener('fullscreenchange', () => updateFullscreenIcon(!!document.fullscreenElement));

const overviewModal = document.getElementById('overviewModal');
const overviewGrid = document.getElementById('overviewGrid');

document.getElementById('btnOverview').addEventListener('click', () => {
    overviewGrid.innerHTML = '';
    slideTitles.forEach((title, idx) => {
        const btn = document.createElement('button');
        btn.className = `p-3.5 rounded-xl border text-left transition ${idx === currentSlide
            ? 'bg-blue-50 border-[#4285F4] text-[#1a0dab] font-semibold'
            : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-700'
            }`;
        btn.innerHTML = `<div class="text-[11px] font-mono text-gray-400">Diapositiva ${idx + 1}</div><div class="text-sm">${title}</div>`;
        btn.onclick = () => goToSlide(idx);
        overviewGrid.appendChild(btn);
    });
    overviewModal.classList.remove('opacity-0', 'pointer-events-none');
});

function closeOverview() { overviewModal.classList.add('opacity-0', 'pointer-events-none'); }
document.getElementById('btnCloseOverview').addEventListener('click', closeOverview);

document.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT' && document.activeElement.type === 'text') {
        if (e.key === 'Enter') applyLatexVariable();
        return;
    }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') nextSlide();
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') prevSlide();
    else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    else if (e.key === 'Escape') closeOverview();
});

window.addEventListener('resize', () => {
    updateNarrativePortrait(currentSlide);
    if (currentSlide === GRAPH_SLIDE) resizeCalculusCanvas();
});

// ============================================================================
// 6. INICIALIZACIÓN
// ============================================================================
window.addEventListener('load', () => {
    document.getElementById('latexInput').value = MODELO_CONFIG.formulaLatex;
    document.getElementById('rangeX0').value = MODELO_CONFIG.tMuestra;

    analizarModeloGlobal(MODELO_CONFIG.formulaLatex);
    applyLatexVariable();
    updateSlides();
});