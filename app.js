// ============================================================================
// 0. VARIABLE ÚNICA PARA LA FÓRMULA PRINCIPAL (CAMBIA AQUÍ Y SE REFLEJA EN TODO)
// ============================================================================
const FORMULA_PRINCIPAL = {
    latex: "30 \\operatorname{sen}\\left(\\frac{5\\pi}{2} x\\right) + 110",
    mathExpr: "30 * sin((5 * pi / 2) * x) + 110",
    variable: "x"
};

// Modelo del monitor ECG de Ramanujan (Diapositiva 4)
const MODELO_ECG = {
    formulaLatex: "72 - 2t^2",
    tStop: 6
};

// ============================================================================
// 1. CONSTANTES Y ESTADO DE NAVEGACIÓN
// ============================================================================
const ECG_SLIDE = 3;
const SLIDE_EJEMPLO = 7;
const SLIDE_EVALUACION = 8;
const SLIDE_OTROS_EJEMPLOS = 9;
const SLIDE_CORAZON_MUERTO = 10;

let currentSlide = 0;
const slides = document.querySelectorAll('.slide');

const slideQueries = [
    "Srinivasa Ramanujan y el Cálculo en el Funcionamiento del Corazón",
    "srinivasa ramanujan nacimiento estudios 1887 erode kumbakonam cambridge",
    "srinivasa ramanujan aportes logros 3900 resultados pi 1729 royal society",
    "muerte 26 de abril de 1920 monitoreo cardíaco H(t)",
    "planteamiento del problema alteración cardíaca actividad eléctrica",
    "el cálculo en el funcionamiento del corazón",
    "función senoidal general F(t) = A(Sin(B(t-C))) + D presión arterial",
    "ejemplo frecuencia cardiaca promedio 30 sen(5π/2 x) + 110 puntos críticos",
    "evaluación de f(x) máximos y mínimos 140 110 80",
    "otros ejemplos corazón acelerado y corazón lento",
    "un corazón muerto f(x) = 0 sen(0πx) + 110",
    "conclusión el cálculo en el funcionamiento del corazón"
];

const slideTitles = [
    "1. Buscador Google (Acatlán Search)",
    "2. Ramanujan: Nacimiento y estudios",
    "3. Ramanujan: Aportes y logros",
    "4. Ramanujan: Muerte y monitor ECG",
    "5. Planteamiento del problema",
    "6. Portada: El Cálculo en el Funcionamiento del Corazón",
    "7. Inicio: Función senoidal general",
    "8. Ejemplo: Frecuencia cardiaca promedio y puntos críticos",
    "9. Evaluación de f(x) y gráfica con puntos",
    "10. Otros ejemplos: Corazón acelerado y lento",
    "11. Un corazón muerto",
    "12. Conclusión"
];

// ============================================================================
// 2. ACTUALIZACIÓN AUTOMÁTICA DE LA FÓRMULA PRINCIPAL EN TODA LA PRESENTACIÓN
// ============================================================================
function renderTex(el, tex, displayMode = false) {
    if (!el) return;
    if (window.katex) {
        try {
            katex.render(tex, el, { throwOnError: false, displayMode });
            return;
        } catch (e) { /* respaldo texto plano */ }
    }
    el.textContent = tex;
}

function aplicarFormulaPrincipalEnTodo() {
    const fLatex = FORMULA_PRINCIPAL.latex;
    let derivLatex = "75\\pi \\cos\\left(\\frac{5\\pi}{2} x\\right)";

    // Calcular derivada simbólica automáticamente si cambia FORMULA_PRINCIPAL.mathExpr
    if (window.math) {
        try {
            const dNode = math.simplify(math.derivative(FORMULA_PRINCIPAL.mathExpr, FORMULA_PRINCIPAL.variable));
            derivLatex = dNode.toTex()
                .replace(/\\sin/g, '\\operatorname{sen}')
                .replace(/\\cdot/g, '');
        } catch (e) { /* usa expresión por defecto */ }
    }

    document.querySelectorAll('[data-formula]').forEach(el => {
        const tipo = el.getAttribute('data-formula');
        if (tipo === 'modelo_principal_box') {
            renderTex(el, `f(x) = ${fLatex}`, true);
        }
        if (tipo === 'ejemplo_promedio_box') {
            renderTex(el, fLatex, true);
        }
        if (tipo === 'paso_fx') {
            renderTex(el, `f(x) = ${fLatex}`, false);
        }
        if (tipo === 'paso_dfx') {
            renderTex(el, `f(x)' = ${derivLatex}`, false);
        }
        if (tipo === 'paso_dfx_cero') {
            renderTex(el, `${derivLatex} = 0`, false);
        }
        if (tipo === 'paso_cos_cero') {
            renderTex(el, `\\cos\\left(\\frac{5\\pi}{2} x\\right) = 0`, false);
        }
    });
}

// ============================================================================
// 3. GRAFICADOR ESTÁTICO PARA LAS DIAPOSITIVAS 8, 9 Y 10
// ============================================================================
function dibujarGraficaEstatica(canvasId, fn, opciones = {}) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !canvas.parentElement) return;

    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = rect.width;
    const h = rect.height;
    if (w === 0 || h === 0) return;

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const xMin = opciones.xMin ?? 0;
    const xMax = opciones.xMax ?? 2;
    const yMin = opciones.yMin ?? 40;
    const yMax = opciones.yMax ?? 180;
    const color = opciones.color ?? '#EA4335';
    const puntos = opciones.puntos ?? [];

    const padL = 44, padR = 16, padT = 16, padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const px = (x) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
    const py = (y) => padT + plotH - ((y - yMin) / (yMax - yMin)) * plotH;

    // Cuadrícula y ejes
    ctx.strokeStyle = '#eef0f2';
    ctx.lineWidth = 1;
    ctx.font = '10px "Roboto Mono", monospace';
    ctx.fillStyle = '#6b7280';

    const yStep = 20;
    ctx.textAlign = 'right';
    for (let y = yMin; y <= yMax; y += yStep) {
        const yy = py(y);
        ctx.beginPath();
        ctx.moveTo(padL, yy);
        ctx.lineTo(padL + plotW, yy);
        ctx.stroke();
        ctx.fillText(y.toString(), padL - 6, yy + 3);
    }

    const xStep = 0.2;
    ctx.textAlign = 'center';
    for (let x = xMin; x <= xMax + 1e-6; x += xStep) {
        const xx = px(x);
        ctx.beginPath();
        ctx.moveTo(xx, padT);
        ctx.lineTo(xx, padT + plotH);
        ctx.stroke();
        ctx.fillText(x.toFixed(1), xx, padT + plotH + 15);
    }

    // Línea base de presión media (110)
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#9ca3af';
    ctx.beginPath();
    ctx.moveTo(padL, py(110));
    ctx.lineTo(padL + plotW, py(110));
    ctx.stroke();
    ctx.restore();

    // Borde del área de gráfica
    ctx.strokeStyle = '#d1d5db';
    ctx.strokeRect(padL, padT, plotW, plotH);

    // Curva de la función
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.8;
    const pasos = 300;
    for (let i = 0; i <= pasos; i++) {
        const x = xMin + (i / pasos) * (xMax - xMin);
        const y = fn(x);
        if (i === 0) ctx.moveTo(px(x), py(y));
        else ctx.lineTo(px(x), py(y));
    }
    ctx.stroke();

    // Puntos destacados (si aplica)
    puntos.forEach(pt => {
        const cx = px(pt.x);
        const cy = py(pt.y);
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = pt.color || '#111827';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.fillStyle = pt.color || '#111827';
        ctx.textAlign = 'left';
        ctx.fillText(pt.label, cx + 7, cy + (pt.offsetY ?? -6));
    });
}

function renderizarGraficasDiapositivaActual() {
    let fnPrincipal = (x) => 30 * Math.sin((5 * Math.PI / 2) * x) + 110;
    if (window.math) {
        try {
            const compiled = math.compile(FORMULA_PRINCIPAL.mathExpr);
            fnPrincipal = (x) => compiled.evaluate({ [FORMULA_PRINCIPAL.variable]: x });
        } catch (e) { /* respaldo */ }
    }

    // Diapositiva 7: Misma gráfica pero SIN los puntos de evaluación
    if (currentSlide === SLIDE_EJEMPLO) {
        dibujarGraficaEstatica('canvasFuncionSinPuntos', fnPrincipal, {
            xMin: 0,
            xMax: 1.6,
            yMin: 60,
            yMax: 160,
            color: '#4285F4',
            puntos: []
        });
    }

    // Diapositiva 8: Gráfica CON los puntos de evaluación
    if (currentSlide === SLIDE_EVALUACION) {
        dibujarGraficaEstatica('canvasEvaluacionPuntos', fnPrincipal, {
            xMin: 0,
            xMax: 1.6,
            yMin: 60,
            yMax: 160,
            color: '#4285F4',
            puntos: [
                { x: 0, y: 110, label: '(0, 110)', color: '#4285F4', offsetY: -8 },
                { x: 0.2, y: 140, label: '(1/5, 140)', color: '#EA4335', offsetY: -8 },
                { x: 0.6, y: 80, label: '(3/5, 80)', color: '#34A853', offsetY: 14 }
            ]
        });
    }

    // Diapositiva 9: Otros ejemplos
    if (currentSlide === SLIDE_OTROS_EJEMPLOS) {
        dibujarGraficaEstatica('canvasCorazonAcelerado', (x) => 60 * Math.sin(Math.PI * x) + 110, {
            xMin: 0,
            xMax: 2.0,
            yMin: 40,
            yMax: 180,
            color: '#EA4335'
        });

        dibujarGraficaEstatica('canvasCorazonLento', (x) => 15 * Math.sin((5 * Math.PI / 4) * x) + 110, {
            xMin: 0,
            xMax: 2.0,
            yMin: 40,
            yMax: 180,
            color: '#4285F4'
        });
    }

    // Diapositiva 10: Corazón muerto
    if (currentSlide === SLIDE_CORAZON_MUERTO) {
        dibujarGraficaEstatica('canvasCorazonMuerto', (x) => 0 * Math.sin(0 * Math.PI * x) + 110, {
            xMin: 0,
            xMax: 2.0,
            yMin: 40,
            yMax: 180,
            color: '#EA4335',
            puntos: [
                { x: 1.0, y: 110, label: 'f(x) = 110 (Sin latido)', color: '#EA4335', offsetY: -10 }
            ]
        });
    }
}

// ============================================================================
// 4. NAVEGACIÓN Y TARJETA 3D FLOTANTE (RAMANUJAN)
// ============================================================================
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

    if (
        currentSlide === SLIDE_EJEMPLO ||
        currentSlide === SLIDE_EVALUACION ||
        currentSlide === SLIDE_OTROS_EJEMPLOS ||
        currentSlide === SLIDE_CORAZON_MUERTO
    ) {
        setTimeout(renderizarGraficasDiapositivaActual, 60);
    }

    if (window.lucide) lucide.createIcons();
}

function updateNarrativePortrait(slideIdx) {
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
// 5. MONITOR ECG (DIAPOSITIVA 4)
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

    const tFlat = MODELO_ECG.tStop;
    const startTime = performance.now();
    let lastTime = startTime;
    let phaseAcc = 0;
    let points = [];

    const banner = document.getElementById('ecgStatusBanner');
    const pulseDot = document.getElementById('ecgPulseDot');
    const statusText = document.getElementById('ecgStatusText');
    const badgeModel = document.getElementById('deathBadgeModel');
    if (badgeModel) badgeModel.textContent = "Modelo: H(6) = 0 lpm · H′(6) = −24 lpm/min";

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
        const H = Math.max(0, 72 - 2 * tMin * tMin);
        const dH = -4 * tMin;
        const isFlatline = elapsed >= tFlat;

        const beatFreq = 0.25 + 1.2 * (H / 72);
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
            statusText.textContent = "ASISTOLIA · t = 6 min · H(6) = 0 lpm · H′(6) = −24 lpm/min";
        }

        ecgAnimId = requestAnimationFrame(animateEcg);
    }

    ecgAnimId = requestAnimationFrame(animateEcg);
}

function stopEcgSequence() {
    if (ecgAnimId) { cancelAnimationFrame(ecgAnimId); ecgAnimId = null; }
}

// ============================================================================
// 6. PANTALLA COMPLETA, ÍNDICE Y TECLADO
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
    if (currentSlide === ECG_SLIDE) setTimeout(startEcgSequence, 150);
    setTimeout(renderizarGraficasDiapositivaActual, 120);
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
    // Permitir escribir libremente en el recuadro editable de la conclusión
    if (e.key === 'ArrowRight' || e.key === 'PageDown') nextSlide();
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') prevSlide();
    else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    else if (e.key === 'Escape') closeOverview();
});

window.addEventListener('resize', () => {
    updateNarrativePortrait(currentSlide);
    renderizarGraficasDiapositivaActual();
});

// ============================================================================
// 7. INICIALIZACIÓN ROBUSTA PARA MÓVILES
// ============================================================================
function renderizarTodoElMatematico() {
    if (window.renderMathInElement) {
        renderMathInElement(document.body, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false }
            ],
            throwOnError: false
        });
    }
    aplicarFormulaPrincipalEnTodo();
}

function esperarLibreriasYArrancar(intentos = 0) {
    if (window.katex && window.renderMathInElement) {
        renderizarTodoElMatematico();
        updateSlides();
    } else if (intentos < 25) {
        // Reintenta cada 200 ms (hasta 5 segundos) si la red móvil va lenta
        setTimeout(() => esperarLibreriasYArrancar(intentos + 1), 200);
    } else {
        // Arranca aunque no haya internet
        aplicarFormulaPrincipalEnTodo();
        updateSlides();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    updateSlides();
    esperarLibreriasYArrancar();
});