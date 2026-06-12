/* ============================================================
   Espiro IA — Lógica de la página
   - Menú móvil
   - Scrollspy (resaltado de navegación)
   - Animaciones al hacer scroll + contadores
   - Onda de pulso del hero (canvas)
   - Demo: simulación de medición espirométrica (canvas)
   - Validación del formulario de contacto
   - Botón "volver arriba" y año automático
   ============================================================ */

(function () {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  document.addEventListener("DOMContentLoaded", () => {
    initYear();
    initMobileMenu();
    initScrollSpy();
    initReveal();
    initBackToTop();
    initHeroWave();
    initDemo();
    initOximeter();
    initContactForm();
  });

  /* ---------- Año automático ---------- */
  function initYear() {
    const el = $("#year");
    if (el) el.textContent = new Date().getFullYear();
  }

  /* ---------- Menú móvil ---------- */
  function initMobileMenu() {
    const toggle = $("#navToggle");
    const menu = $("#navMenu");
    if (!toggle || !menu) return;

    const close = () => {
      menu.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir menú");
    };

    toggle.addEventListener("click", () => {
      const open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    });

    // Cerrar al hacer clic en un enlace
    $$(".nav-link", menu).forEach((link) =>
      link.addEventListener("click", close)
    );

    // Cerrar al pasar a escritorio
    window.addEventListener("resize", () => {
      if (window.innerWidth > 880) close();
    });
  }

  /* ---------- Scrollspy ---------- */
  function initScrollSpy() {
    const links = $$(".nav-link");
    const map = new Map();
    links.forEach((link) => {
      const id = link.getAttribute("href");
      if (id && id.startsWith("#")) {
        const section = document.querySelector(id);
        if (section) map.set(section, link);
      }
    });
    if (!map.size) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            links.forEach((l) => l.classList.remove("is-active"));
            const active = map.get(entry.target);
            if (active) active.classList.add("is-active");
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    map.forEach((_, section) => observer.observe(section));
  }

  /* ---------- Reveal on scroll + contadores ---------- */
  function initReveal() {
    const items = $$(".reveal");
    if (prefersReduced || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("visible"));
      $$(".stat-num").forEach((el) => animateCounter(el, true));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            $$(".stat-num", entry.target).forEach((el) => animateCounter(el));
            if (entry.target.classList.contains("stat-num")) {
              animateCounter(entry.target);
            }
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.18 }
    );

    items.forEach((el) => observer.observe(el));
    // Observar también los contadores directamente
    $$(".stat-num").forEach((el) => observer.observe(el));
  }

  function animateCounter(el, instant = false) {
    if (el.dataset.done) return;
    el.dataset.done = "1";
    const target = parseFloat(el.dataset.count || "0");
    const suffix = el.dataset.suffix || "";
    if (instant) {
      el.textContent = target + suffix;
      return;
    }
    const duration = 1400;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target + suffix;
    };
    requestAnimationFrame(step);
  }

  /* ---------- Botón volver arriba ---------- */
  function initBackToTop() {
    const btn = $("#backToTop");
    if (!btn) return;
    const onScroll = () => {
      if (window.scrollY > 600) btn.hidden = false;
      else btn.hidden = true;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
    });
    onScroll();
  }

  /* ---------- Utilidad: canvas nítido (HiDPI) ---------- */
  function setupCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssH = canvas.height; // alto definido en el atributo HTML
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: cssH };
  }

  /* ---------- Onda de pulso del hero ---------- */
  function initHeroWave() {
    const canvas = $("#heroWave");
    if (!canvas) return;
    let { ctx, w, h } = setupCanvas(canvas);

    window.addEventListener("resize", () => {
      ({ ctx, w, h } = setupCanvas(canvas));
    });

    // Forma de un latido (pletismografía / pulso)
    const beat = (x) => {
      const t = x % 1;
      if (t < 0.10) return Math.sin((t / 0.10) * Math.PI) * 0.25;
      if (t < 0.16) return -0.12;
      if (t < 0.24) return Math.sin(((t - 0.16) / 0.08) * Math.PI) * 1.0; // pico R
      if (t < 0.30) return -0.18;
      if (t < 0.46) return Math.sin(((t - 0.30) / 0.16) * Math.PI) * 0.32; // onda T
      return 0;
    };

    let offset = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);

      // rejilla
      ctx.strokeStyle = "rgba(37,99,235,0.12)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 26) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 26) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // trazo
      const mid = h / 2;
      const amp = h * 0.34;
      const cycles = 3;
      ctx.beginPath();
      for (let px = 0; px <= w; px++) {
        const x = (px / w) * cycles + offset;
        const y = mid - beat(x) * amp;
        if (px === 0) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, "#2563eb");
      grad.addColorStop(1, "#0369a1");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = "round";
      ctx.shadowColor = "rgba(37,99,235,0.45)";
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (!prefersReduced) {
        offset += 0.01;
        requestAnimationFrame(draw);
      }
    };
    draw();
  }

  /* ---------- Demo: simulación espirométrica ---------- */
  function initDemo() {
    const canvas = $("#spiroCanvas");
    const btn = $("#simBtn");
    if (!canvas || !btn) return;

    let dims = setupCanvas(canvas);
    window.addEventListener("resize", () => {
      dims = setupCanvas(canvas);
      if (lastCurve) drawCurve(lastCurve, 1); // redibujar estático
    });

    const escenarios = [
      {
        clase: "Normal",
        estado: "normal",
        ratio: [0.78, 0.85],
        fvc: [3.9, 5.1],
        spo2: [96, 99],
        desc: "Función pulmonar dentro de parámetros normales.",
      },
      {
        clase: "Patrón obstructivo",
        estado: "obstructivo",
        ratio: [0.45, 0.68],
        fvc: [3.4, 4.7],
        spo2: [92, 97],
        desc: "FEV1/FVC reducido: compatible con obstrucción del flujo aéreo.",
      },
      {
        clase: "Patrón restrictivo",
        estado: "restrictivo",
        ratio: [0.79, 0.88],
        fvc: [1.9, 2.9],
        spo2: [92, 97],
        desc: "FVC disminuido con índice conservado: sugiere restricción.",
      },
      {
        clase: "Patrón mixto",
        estado: "mixto",
        ratio: [0.46, 0.66],
        fvc: [1.9, 2.8],
        spo2: [89, 95],
        desc: "Reducción combinada de FVC e índice: patrón mixto.",
      },
    ];

    const rand = (min, max) => Math.random() * (max - min) + min;
    let lastCurve = null;
    let animating = false;

    btn.addEventListener("click", () => {
      if (animating) return;
      const esc = escenarios[Math.floor(Math.random() * escenarios.length)];
      const ratio = rand(esc.ratio[0], esc.ratio[1]);
      const fvc = rand(esc.fvc[0], esc.fvc[1]);
      const fev1 = fvc * ratio;
      const tau = -1 / Math.log(1 - ratio); // constante de tiempo del modelo exponencial
      const pef = fvc / tau; // flujo pico aproximado (L/s)
      const spo2 = Math.round(rand(esc.spo2[0], esc.spo2[1]));

      const datos = { esc, ratio, fvc, fev1, tau, pef, spo2 };
      lastCurve = datos;

      updateReadout(datos);
      animateCurve(datos);
    });

    function updateReadout(d) {
      const badge = $("#resultBadge");
      badge.dataset.state = d.esc.estado;
      $("#resultValue").textContent = d.esc.clase;
      $("#resultDesc").textContent = d.esc.desc;

      animateNumber($("#mFvc"), d.fvc, 2);
      animateNumber($("#mFev1"), d.fev1, 2);
      animateNumber($("#mRatio"), d.ratio * 100, 0);
      animateNumber($("#mPef"), d.pef, 1);
      animateNumber($("#mSpo2"), d.spo2, 0);
    }

    function animateNumber(el, target, decimals) {
      if (prefersReduced) {
        el.textContent = target.toFixed(decimals);
        return;
      }
      const start = performance.now();
      const dur = 1100;
      const tick = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * eased).toFixed(decimals);
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = target.toFixed(decimals);
      };
      requestAnimationFrame(tick);
    }

    // Geometría compartida para dibujar la curva
    function geometry() {
      const { w, h } = dims;
      const pad = { l: 46, r: 16, t: 16, b: 34 };
      return {
        w, h, pad,
        plotW: w - pad.l - pad.r,
        plotH: h - pad.t - pad.b,
        tMax: 6, // segundos
        vMax: 6, // litros (escala fija para comparar)
      };
    }

    function drawAxes(g) {
      const { ctx } = dims;
      const { pad, plotW, plotH, tMax, vMax, h } = g;
      ctx.clearRect(0, 0, g.w, g.h);

      // rejilla
      ctx.strokeStyle = "rgba(30,58,95,0.10)";
      ctx.fillStyle = "rgba(69,84,110,0.9)";
      ctx.lineWidth = 1;
      ctx.font = "11px Segoe UI, sans-serif";

      // líneas horizontales (volumen)
      for (let v = 0; v <= vMax; v++) {
        const y = pad.t + plotH - (v / vMax) * plotH;
        ctx.beginPath();
        ctx.moveTo(pad.l, y);
        ctx.lineTo(pad.l + plotW, y);
        ctx.stroke();
        ctx.fillText(v + "L", 8, y + 4);
      }
      // líneas verticales (tiempo)
      for (let t = 0; t <= tMax; t++) {
        const x = pad.l + (t / tMax) * plotW;
        ctx.beginPath();
        ctx.moveTo(x, pad.t);
        ctx.lineTo(x, pad.t + plotH);
        ctx.stroke();
        ctx.fillText(t + "s", x - 6, h - 12);
      }

      // ejes
      ctx.strokeStyle = "rgba(30,58,95,0.30)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pad.l, pad.t);
      ctx.lineTo(pad.l, pad.t + plotH);
      ctx.lineTo(pad.l + plotW, pad.t + plotH);
      ctx.stroke();
    }

    // Dibuja la curva hasta una fracción "progress" (0..1) del tiempo total
    function drawCurve(d, progress) {
      const g = geometry();
      const { ctx } = dims;
      const { pad, plotW, plotH, tMax, vMax } = g;
      drawAxes(g);

      const vt = (t) => d.fvc * (1 - Math.exp(-t / d.tau));
      const xOf = (t) => pad.l + (t / tMax) * plotW;
      const yOf = (v) => pad.t + plotH - (Math.min(v, vMax) / vMax) * plotH;

      const tEnd = tMax * progress;

      // curva FVC (cyan)
      ctx.beginPath();
      const steps = 240;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * tEnd;
        const x = xOf(t);
        const y = yOf(vt(t));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#0369a1";
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "round";
      ctx.shadowColor = "rgba(3,105,161,0.4)";
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // marcador FEV1 a 1 s (verde) cuando ya se dibujó
      if (tEnd >= 1) {
        const x1 = xOf(1);
        const y1 = yOf(d.fev1);
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = "rgba(15,118,110,0.9)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x1, pad.t + plotH);
        ctx.lineTo(x1, y1);
        ctx.lineTo(pad.l, y1);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#0f766e";
        ctx.beginPath();
        ctx.arc(x1, y1, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // línea de meseta FVC al completar
      if (progress >= 0.999) {
        const yF = yOf(d.fvc);
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = "rgba(3,105,161,0.5)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pad.l, yF);
        ctx.lineTo(pad.l + plotW, yF);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    function animateCurve(d) {
      if (prefersReduced) {
        drawCurve(d, 1);
        return;
      }
      animating = true;
      btn.disabled = true;
      btn.textContent = "Midiendo…";
      const start = performance.now();
      const dur = 2200;
      const tick = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 2);
        drawCurve(d, Math.max(eased, 0.001));
        if (p < 1) requestAnimationFrame(tick);
        else {
          animating = false;
          btn.disabled = false;
          btn.textContent = "▶ Simular de nuevo";
        }
      };
      requestAnimationFrame(tick);
    }

    // Dibujo inicial vacío (solo ejes)
    drawAxes(geometry());
  }

  /* ---------- Oxímetro MAX3010x: señal PPG en vivo ---------- */
  function initOximeter() {
    const canvas = $("#oxiCanvas");
    if (!canvas) return;
    let { ctx, w, h } = setupCanvas(canvas);

    window.addEventListener("resize", () => {
      ({ ctx, w, h } = setupCanvas(canvas));
    });

    const spo2El = $("#oxiSpo2");
    const bpmEl = $("#oxiBpm");
    const piEl = $("#oxiPi");

    // Forma de onda fotopletismográfica (latido con muesca dícrota)
    const ppg = (x) => {
      const t = x % 1;
      const systolic = Math.exp(-Math.pow((t - 0.16) / 0.10, 2));   // pico sistólico
      const dicrotic = 0.35 * Math.exp(-Math.pow((t - 0.42) / 0.12, 2)); // onda dícrota
      return systolic + dicrotic;
    };

    let offset = 0;
    let frame = 0;

    const draw = () => {
      ctx.clearRect(0, 0, w, h);

      // rejilla suave
      ctx.strokeStyle = "rgba(30,58,95,0.08)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 28) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 28) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      const cycles = 2.6;
      // Dos trazos: LED rojo (arriba) e infrarrojo (abajo)
      const drawTrace = (color, baseY, amp, phase) => {
        ctx.beginPath();
        for (let px = 0; px <= w; px++) {
          const x = (px / w) * cycles + offset + phase;
          const y = baseY - ppg(x) * amp;
          if (px === 0) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = "round";
        ctx.shadowColor = color;
        ctx.shadowBlur = 6;
        ctx.stroke();
        ctx.shadowBlur = 0;
      };

      drawTrace("#e0524f", h * 0.42, h * 0.26, 0);      // LED rojo (660 nm)
      drawTrace("#2563eb", h * 0.86, h * 0.24, 0.04);   // infrarrojo (940 nm)

      // Variación sutil de los valores cada cierto número de frames
      if (frame % 70 === 0) {
        if (spo2El) spo2El.textContent = String(96 + Math.floor(Math.random() * 3)); // 96-98
        if (bpmEl) bpmEl.textContent = String(70 + Math.floor(Math.random() * 14)); // 70-83
        if (piEl) piEl.textContent = (3.4 + Math.random() * 1.6).toFixed(1);          // 3.4-5.0
      }
      frame++;

      if (!prefersReduced) {
        offset += 0.012;
        requestAnimationFrame(draw);
      }
    };
    draw();
  }

  /* ---------- Formulario de contacto ---------- */
  function initContactForm() {
    const form = $("#contactForm");
    if (!form) return;
    const success = $("#formSuccess");

    const validators = {
      nombre: (v) => (v.trim().length >= 2 ? "" : "Ingresa tu nombre (mínimo 2 caracteres)."),
      email: (v) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
          ? ""
          : "Ingresa un correo electrónico válido.",
      mensaje: (v) => (v.trim().length >= 10 ? "" : "El mensaje debe tener al menos 10 caracteres."),
    };

    const showError = (name, msg) => {
      const field = form.querySelector(`#${name}`).closest(".field");
      const errEl = form.querySelector(`.error-msg[data-for="${name}"]`);
      if (errEl) errEl.textContent = msg;
      field.classList.toggle("invalid", Boolean(msg));
      return !msg;
    };

    // Validación en vivo al salir del campo
    Object.keys(validators).forEach((name) => {
      const input = form.querySelector(`#${name}`);
      if (!input) return;
      input.addEventListener("blur", () => showError(name, validators[name](input.value)));
      input.addEventListener("input", () => {
        const field = input.closest(".field");
        if (field.classList.contains("invalid")) {
          showError(name, validators[name](input.value));
        }
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = true;
      let firstInvalid = null;
      Object.keys(validators).forEach((name) => {
        const input = form.querySelector(`#${name}`);
        const valid = showError(name, validators[name](input.value));
        if (!valid && !firstInvalid) firstInvalid = input;
        ok = ok && valid;
      });

      if (!ok) {
        if (success) success.hidden = true;
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      // Envío del mensaje por WhatsApp (número de Bolivia)
      const phone = "59168631462"; // +591 68631462 sin signos ni espacios
      const nombre = form.querySelector("#nombre").value.trim();
      const email = form.querySelector("#email").value.trim();
      const mensaje = form.querySelector("#mensaje").value.trim();
      const texto =
        `Hola, soy ${nombre}.%0A` +
        `Correo: ${email}%0A%0A` +
        `${mensaje}%0A%0A` +
        `(Enviado desde la web de SpiroSense AI)`;

      // Abrir WhatsApp en una pestaña nueva
      window.open(`https://wa.me/${phone}?text=${texto}`, "_blank", "noopener");

      form.reset();
      if (success) {
        success.hidden = false;
        success.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "center" });
      }
    });
  }
})();
