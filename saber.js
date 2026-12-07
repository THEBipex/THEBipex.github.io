// «Lo que sé hacer»: la malla de la carrera.
// - Elegir un área (o pasar sobre su tarjeta o sobre un ramo) resalta sus ramos en la malla; «Mis seis electivos» resalta los electivos.
// - Con GSAP y sin movimiento reducido, el avance cuenta y la malla se arma semestre por semestre al aparecer.
(function () {
  'use strict';

  var seccion = document.getElementById('areas');
  if (!seccion) return;
  var todos = function (sel) { return Array.prototype.slice.call(seccion.querySelectorAll(sel)); };
  var botones = todos('.filtro button');
  var ramos = todos('.malla ul li');
  var tarjetas = todos('.areas > div');
  var elegida = null;

  // clave: un área (software, datos...) o «electivo», que cruza las áreas.
  function coincide(li, clave) { return clave === 'electivo' ? li.classList.contains('electivo') : li.dataset.area === clave; }
  function resaltar(clave) {
    ramos.forEach(function (li) {
      li.classList.toggle('tenue', !!clave && !coincide(li, clave));
      li.classList.toggle('marcado', !!clave && coincide(li, clave));
    });
    var porArea = clave && clave !== 'electivo';
    tarjetas.forEach(function (t) { t.classList.toggle('tenue', !!porArea && t.dataset.area !== clave); });
  }

  botones.forEach(function (b) {
    var clave = b.dataset.area || b.dataset.filtro;
    b.addEventListener('click', function () {
      elegida = elegida === clave ? null : clave;
      botones.forEach(function (o) { o.setAttribute('aria-pressed', String((o.dataset.area || o.dataset.filtro) === elegida)); });
      resaltar(elegida);
    });
  });

  // Pasar el puntero es solo un adelanto: al salir vuelve lo que esté elegido.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var asomar = function (el) {
      var area = el.dataset.area;
      if (area === 'base') return;
      el.addEventListener('pointerenter', function () { resaltar(area); });
      el.addEventListener('pointerleave', function () { resaltar(elegida); });
    };
    tarjetas.forEach(asomar);
    ramos.forEach(asomar);
  }

  // ---------- Entrada animada ----------
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  var cifra = seccion.querySelector('[data-contar]');
  var barra = seccion.querySelector('.barra-avance i');
  var meta = Number(cifra.dataset.contar), cuenta = { v: 0 };
  var final = barra.style.getPropertyValue('--v');
  cifra.textContent = '0';
  gsap.timeline({ scrollTrigger: { trigger: '.avance', start: 'top 80%', once: true } })
    .to(cuenta, { v: meta, duration: 1.6, ease: 'power2.out', onUpdate: function () { cifra.textContent = Math.round(cuenta.v); }, onComplete: function () { cifra.textContent = meta; } }, 0)
    .fromTo(barra, { '--v': 0 }, { '--v': final, duration: 1.6, ease: 'power2.out' }, 0);

  // La malla se arma de izquierda a derecha: cada semestre cae un poco después del anterior.
  // clearProps devuelve la opacidad y la escala al CSS, que las usa para resaltar.
  var semestres = todos('.malla > li');
  var armado = gsap.timeline({ scrollTrigger: { trigger: '.malla', start: 'top 82%', once: true } });
  semestres.forEach(function (s, i) {
    armado.from(s.querySelectorAll('.sem, ul li'), { y: -26, autoAlpha: 0, duration: .5, stagger: .045, ease: 'power3.out', clearProps: 'opacity,visibility,transform' }, i * .09);
  });

  gsap.from(seccion.querySelectorAll('.proyectos > *'), {
    y: 26, autoAlpha: 0, duration: .7, stagger: .1, ease: 'power3.out', clearProps: 'opacity,visibility,transform',
    scrollTrigger: { trigger: '.proyectos', start: 'top 85%', once: true }
  });

  gsap.from(tarjetas, {
    y: 30, autoAlpha: 0, duration: .7, stagger: .08, ease: 'power3.out', clearProps: 'opacity,visibility,transform',
    scrollTrigger: { trigger: '.areas', start: 'top 85%', once: true }
  });
})();
