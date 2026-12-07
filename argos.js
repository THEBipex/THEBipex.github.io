// Animaciones de la sección ARGOS, con GSAP y ScrollTrigger.
// - Cifras: los números cuentan al aparecer.
// - Historia: las capturas pasan a un escenario fijo; cada paso las cambia con un barrido y marca sus partes.
//   Cada paso tiene además su propia animación (ciclo, flujo, fórmula, formulario, teléfonos).
// - Cierre: el ojo de ARGOS despierta al aparecer, parpadea y lleva a argosspa.cl.
// Sin GSAP o con movimiento reducido, la página queda completa y quieta (ver estilos.css).
(function () {
  'use strict';

  var seccion = document.getElementById('argos');
  if (!seccion) return;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- El ojo del cierre: una copia del emblema del umbral, con sus párpados ----------
  var ojos = [];
  var molde = document.querySelector('.umbral .ojo');
  var marco = seccion.querySelector('.ojo-cta');
  if (molde && marco && window.Parpados) {
    var svg = molde.cloneNode(true);
    svg.setAttribute('class', 'emblema');
    // Los recortes llevan id: la copia necesita los suyos.
    Array.prototype.forEach.call(svg.querySelectorAll('clipPath'), function (c) {
      var nuevo = 'cta-' + c.id;
      svg.querySelector('[clip-path="url(#' + c.id + ')"]').setAttribute('clip-path', 'url(#' + nuevo + ')');
      c.id = nuevo;
    });
    Array.prototype.forEach.call(svg.querySelectorAll('.tapa, .pestana'), function (p) { p.removeAttribute('d'); });
    marco.replaceChildren(svg);
    ojos = Parpados.preparar(svg);
    ojos.forEach(function (o) { Parpados.abrir(o, 1); });
  }

  if (quieto || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('historia-viva');
  var todos = function (sel, en) { return Array.prototype.slice.call((en || seccion).querySelectorAll(sel)); };
  var limitar = function (v) { return Math.min(1, Math.max(0, v)); };

  // ---------- Cifras ----------
  gsap.from(todos('.cifras li'), {
    y: 30, autoAlpha: 0, duration: .8, stagger: .12, ease: 'power3.out',
    scrollTrigger: { trigger: '.cifras', start: 'top 82%', toggleActions: 'play none none reverse' }
  });
  gsap.from('.sello', {
    scale: 1.7, rotation: -14, autoAlpha: 0, duration: .7, delay: .15, ease: 'back.out(1.8)',
    scrollTrigger: { trigger: '.cifras', start: 'top 82%', toggleActions: 'play none none reverse' }
  });
  todos('[data-cuenta]').forEach(function (el) {
    var meta = Number(el.dataset.cuenta), cuenta = { v: 0 };
    el.textContent = '0';
    gsap.to(cuenta, {
      v: meta, duration: 1.4, ease: 'power2.out',
      onUpdate: function () { el.textContent = Math.round(cuenta.v); },
      onComplete: function () { el.textContent = meta; },
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
    });
  });

  // ---------- Historia ----------
  var escenario = seccion.querySelector('.escenario');
  var capas = escenario.querySelector('.capas');
  var modulo = escenario.querySelector('.ventana-modulo');
  var riel = todos('.riel li', escenario);
  var pasos = todos('.paso');
  escenario.removeAttribute('aria-hidden');   // ahora las capturas, con su texto alternativo, viven aquí

  pasos.forEach(function (paso, i) {
    var capa = paso.querySelector('.capa');
    capas.appendChild(capa);
    var lienzo = capa.querySelector('.lienzo');

    // La captura nueva barre desde abajo sobre la anterior, con un leve acercamiento.
    if (i > 0) {
      gsap.timeline({ scrollTrigger: { trigger: paso, start: 'top 85%', end: 'top 30%', scrub: .4 } })
        .fromTo(capa, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut' }, 0)
        .fromTo(lienzo, { scale: 1.12, yPercent: 6 }, { scale: 1, yPercent: 0, ease: 'power2.out' }, 0);
    }
    // Los marcadores aparecen uno tras otro mientras se lee el paso.
    var pines = todos('.pines li', capa);
    if (pines.length) {
      gsap.fromTo(pines, { scale: .3, autoAlpha: 0 }, {
        scale: 1, autoAlpha: 1, stagger: .35, ease: 'back.out(2.2)',
        scrollTrigger: { trigger: paso, start: i ? 'top 40%' : 'top 75%', end: i ? 'center 45%' : 'top 25%', scrub: .5 }
      });
    }
    // Riel de avance y nombre del módulo en la barra de la ventana.
    gsap.fromTo(riel[i], { '--r': 0 }, { '--r': 1, ease: 'none', scrollTrigger: { trigger: paso, start: 'top center', end: 'bottom center', scrub: true } });
    ScrollTrigger.create({
      trigger: paso, start: 'top center', end: 'bottom center',
      onToggle: function (st) { if (st.isActive) modulo.textContent = paso.dataset.modulo; }
    });
    // El texto entra en orden.
    gsap.from(paso.querySelector('.texto').children, {
      y: 28, autoAlpha: 0, duration: .7, stagger: .08, ease: 'power3.out',
      scrollTrigger: { trigger: paso, start: 'top 72%', toggleActions: 'play none none reverse' }
    });
  });

  // Incidentes: la línea se llena y cada etapa se marca al alcanzarla.
  var ciclo = seccion.querySelector('.ciclo');
  if (ciclo) {
    var etapas = todos('li', ciclo);
    ScrollTrigger.create({
      trigger: ciclo, start: 'top 80%', end: 'top 35%', scrub: true,
      onUpdate: function (st) {
        ciclo.style.setProperty('--c', st.progress.toFixed(3));
        etapas.forEach(function (li, k) { li.classList.toggle('listo', st.progress >= k / (etapas.length - 1) - .001); });
      }
    });
    ciclo.style.setProperty('--c', 0);
  }

  // Turnos: propone, revisa y aprueba se encienden en orden.
  var flujo = seccion.querySelector('.flujo');
  if (flujo) {
    var fases = todos('li', flujo);
    var pintar = function (p) {
      fases.forEach(function (li, k) {
        li.classList.toggle('listo', p >= k / fases.length + .05);
        if (k) li.style.setProperty('--l', limitar(p * fases.length - k + .3).toFixed(3));
      });
    };
    pintar(0);
    ScrollTrigger.create({ trigger: flujo, start: 'top 80%', end: 'top 40%', scrub: true, onUpdate: function (st) { pintar(st.progress); } });
  }

  // Indicadores: la fórmula se arma bloque a bloque y al final aparece el resultado.
  var bloques = todos('.formula span:not(.ej)');
  if (bloques.length) {
    gsap.fromTo(bloques, { y: 16, scale: .8, autoAlpha: 0 }, {
      y: 0, scale: 1, autoAlpha: 1, stagger: .3, ease: 'back.out(2)',
      scrollTrigger: { trigger: '.formula', start: 'top 85%', end: 'top 40%', scrub: .5 }
    });
  }

  // Configuración no-code: cada tipo de campo se marca y su fila entra al formulario.
  var tipos = todos('.tipos li'), filas = todos('.formulario li');
  if (filas.length) {
    var armar = gsap.timeline({ scrollTrigger: { trigger: '.armado', start: 'top 85%', end: 'top 35%', scrub: .5 } });
    filas.forEach(function (fila, k) {
      armar.fromTo(tipos[k], { backgroundColor: 'rgba(244, 201, 63, 0)' }, { backgroundColor: 'rgba(244, 201, 63, 1)', duration: .3 }, k)
        .fromTo(fila, { x: -48, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .7, ease: 'power3.out' }, k + .2);
    });
  }

  // App del inspector: los tres teléfonos se abren en abanico.
  var telefonos = capas.querySelector('.telefonos');
  if (telefonos) {
    gsap.fromTo(telefonos, { '--a': 0 }, {
      '--a': 1, ease: 'power2.out',
      scrollTrigger: { trigger: pasos[pasos.length - 1], start: 'top 70%', end: 'top 20%', scrub: .5 }
    });
  }

  // ---------- Cierre ----------
  gsap.from(todos('.chips li'), {
    y: 18, autoAlpha: 0, duration: .5, stagger: .05, ease: 'power3.out',
    scrollTrigger: { trigger: '.chips', start: 'top 88%', toggleActions: 'play none none reverse' }
  });

  if (ojos.length) {
    var central = ojos.filter(function (o) { return o.central; });
    var ronda = ojos.filter(function (o) { return !o.central; });
    var abrirTodos = function (lista, v) { lista.forEach(function (o) { Parpados.abrir(o, v); }); };
    var parpadear = function (lista, retraso) {
      var e = { a: 1 };
      return gsap.to(e, { a: 0, duration: .09, delay: retraso || 0, ease: 'power2.in', yoyo: true, repeat: 1, onUpdate: function () { abrirTodos(lista, e.a); } });
    };
    // Despierta al aparecer: primero el central y luego, en ronda, los ojitos.
    abrirTodos(ojos, 0);
    var despertar = gsap.timeline({ paused: true });
    var c = { a: 0 };
    despertar.to(c, { a: 1, duration: .7, ease: 'power2.out', onUpdate: function () { abrirTodos(central, c.a); } });
    ronda.forEach(function (o) {
      var e = { a: 0 };
      despertar.to(e, { a: 1, duration: .35, ease: 'power2.out', onUpdate: function () { Parpados.abrir(o, e.a); } }, .45 + o.ronda * .6);
    });
    // Después parpadea de vez en cuando, solo mientras se ve.
    var visible = false, reloj = null;
    var programar = function () {
      reloj = gsap.delayedCall(2.6 + Math.random() * 3, function () { if (visible) parpadear(central); programar(); });
    };
    ScrollTrigger.create({
      trigger: '.despertar', start: 'top 85%', end: 'bottom top',
      onEnter: function () { despertar.play(); },
      onToggle: function (st) {
        visible = st.isActive;
        if (visible && !reloj) programar();
        if (!visible && reloj) { reloj.kill(); reloj = null; }
      }
    });
    // Al pasar el puntero o llegar con el teclado, los ojitos parpadean en ronda.
    var enlace = seccion.querySelector('.despertar');
    var saludar = function () {
      if (despertar.progress() < 1) return;
      ronda.forEach(function (o) { parpadear([o], o.ronda * .45); });
      parpadear(central, .5);
    };
    enlace.addEventListener('pointerenter', saludar);
    enlace.addEventListener('focus', saludar);
  }

  // El cambio de tema cambia alturas: se recalculan los disparadores.
  new MutationObserver(function () { requestAnimationFrame(function () { ScrollTrigger.refresh(); }); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-color'] });
  if (document.fonts) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
