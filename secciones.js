// Transiciones entre secciones y línea de tiempo de Experiencia, con GSAP y ScrollTrigger.
// - Cada sección queda pegada al llegar a su final y la siguiente sube encima como una hoja (html.apiladas, ver estilos.css).
// - Los títulos de sección suben desde una línea al aparecer.
// - Experiencia: la línea baja con el scroll; cada experiencia se enciende al alcanzarla y sus tecnologías entran en ronda.
// Con movimiento reducido o sin GSAP no se hace nada: la página queda completa y quieta.
(function () {
  'use strict';

  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var raiz = document.documentElement;
  var secciones = Array.prototype.slice.call(document.querySelectorAll('main > section'));

  // ---------- Secciones apiladas ----------
  raiz.classList.add('apiladas');
  // --pega: la sección se pega cuando su borde inferior toca el de la pantalla (si es más alta que la pantalla, top negativo).
  var pegar = function () {
    secciones.forEach(function (s) { s.style.setProperty('--pega', Math.min(0, innerHeight - s.offsetHeight) + 'px'); });
  };
  pegar();
  if (window.ResizeObserver) new ResizeObserver(pegar).observe(document.querySelector('main'));
  // Mientras ScrollTrigger mide, las secciones vuelven a su lugar: pegadas o escaladas, medirían corrido.
  ScrollTrigger.addEventListener('refreshInit', function () { raiz.classList.add('midiendo'); });
  ScrollTrigger.addEventListener('refresh', function () { raiz.classList.remove('midiendo'); pegar(); });

  secciones.forEach(function (s, i) {
    var siguiente = secciones[i + 1];
    if (!siguiente) return;
    gsap.fromTo(s, { '--tapa': 0 }, {
      '--tapa': 1, ease: 'none',
      scrollTrigger: { trigger: siguiente, start: 'top bottom', end: 'top top', scrub: true }
    });
  });

  // ---------- Títulos ----------
  document.querySelectorAll('main > section > h2, footer > h2').forEach(function (h2) {
    gsap.fromTo(h2, { y: 50, clipPath: 'inset(0% 0% 100% 0%)' }, {
      y: 0, clipPath: 'inset(0% 0% -20% 0%)', duration: .9, ease: 'power3.out',
      scrollTrigger: { trigger: h2, start: 'top 88%', toggleActions: 'play none none reverse' }
    });
  });

  // ---------- Línea de tiempo ----------
  var linea = document.querySelector('.linea-tiempo');
  if (linea) {
    gsap.fromTo(linea, { '--riel': 0 }, {
      '--riel': 1, ease: 'none',
      scrollTrigger: { trigger: linea, start: 'top 65%', end: 'bottom 65%', scrub: .3 }
    });
    linea.querySelectorAll('.hito').forEach(function (hito) {
      var cuerpo = hito.querySelector('.hito-cuerpo');
      var tl = gsap.timeline({
        paused: true,
        defaults: { ease: 'power3.out' }
      });
      tl.from(hito.querySelector('.fecha'), { y: 16, autoAlpha: 0, duration: .5 }, 0)
        .from(cuerpo.querySelectorAll('h3, p'), { y: 22, autoAlpha: 0, duration: .6, stagger: .08 }, .05)
        .from(cuerpo.querySelectorAll('.tec li'), { y: 14, scale: .7, autoAlpha: 0, duration: .45, stagger: .045, ease: 'back.out(2.2)' }, .3);
      ScrollTrigger.create({
        trigger: hito, start: 'top 65%',
        onEnter: function () { hito.classList.add('encendido'); tl.play(); },
        onLeaveBack: function () { hito.classList.remove('encendido'); tl.reverse(); }
      });
    });
  }
})();
