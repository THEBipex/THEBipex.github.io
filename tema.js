// Cada foto es un tema: "dia" (claro) y "noche" (oscuro).
// data-tema gira la foto al instante; data-color cambia colores y disposición a mitad del giro,
// cuando la foto y el nombre están de canto; data-fase ("sale" / "entra") anima el nombre y los botones.
(function () {
  'use strict';

  var MITAD = 550;      // ms hasta que la foto queda de canto
  var ENTRADA = 1400;   // ms que dura la entrada del nombre y los botones
  var CADA = 10000;     // ms entre rotaciones automáticas

  var raiz = document.documentElement;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)');
  var elegibles = document.querySelectorAll('[data-poner]');
  var alternadores = document.querySelectorAll('[data-alternar]');
  var pausa = document.querySelector('[data-pausa]');
  // El botón para pausar o reanudar la rotación es solo para la versión de prueba (localhost); en el sitio publicado no va.
  var local = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (pausa && !local) { pausa.remove(); pausa = null; }
  var reloj = null;
  var mitad = null;
  var fin = null;

  // Alto real del menú (cambia si se parte en dos líneas): la foto vertical se ubica justo debajo (ver estilos.css, --barra).
  var portada = document.querySelector('.portada'), barra = portada && portada.querySelector('.barra');
  if (barra) {
    var medirBarra = function () { portada.style.setProperty('--barra', barra.offsetHeight + 'px'); };
    medirBarra();
    if (window.ResizeObserver) new ResizeObserver(medirBarra).observe(barra);
  }

  function leer() { try { return localStorage.getItem('tema'); } catch (e) { return null; } }
  function guardar(t) { try { localStorage.setItem('tema', t); } catch (e) { /* sin almacenamiento */ } }
  function otro() { return raiz.dataset.tema === 'dia' ? 'noche' : 'dia'; }

  function colorear(t) {
    var activo = document.activeElement;
    var alterna = activo && activo.matches('[data-alternar]');
    var antes = alterna ? activo.getBoundingClientRect().top : 0;

    raiz.classList.add('cambia');   // sin fundidos: todo cambia en el mismo cuadro
    raiz.dataset.color = t;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(raiz).getPropertyValue('--app').trim();
    void document.body.offsetWidth;
    raiz.classList.remove('cambia');

    if (!alterna) return;
    if (activo.offsetParent) {
      // El botón del pie sigue bajo el cursor aunque la página cambie de alto.
      scrollBy({ top: activo.getBoundingClientRect().top - antes, behavior: 'instant' });
    } else {
      // Cada tema tiene su propio botón: el foco pasa al que quedó visible.
      var visible = Array.prototype.find.call(alternadores, function (b) { return b.offsetParent; });
      if (visible) visible.focus({ preventScroll: true });
    }
  }

  function poner(t, animar) {
    animar = animar && !quieto.matches && raiz.dataset.tema !== t;
    clearTimeout(mitad);
    clearTimeout(fin);
    raiz.classList.toggle('mueve', animar);
    raiz.dataset.tema = t;
    elegibles.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.poner === t)); });

    if (!animar) {
      delete raiz.dataset.fase;
      colorear(t);
      return;
    }
    raiz.dataset.fase = 'sale';
    mitad = setTimeout(function () {
      raiz.dataset.fase = 'entra';
      colorear(t);
      fin = setTimeout(function () { delete raiz.dataset.fase; }, ENTRADA);
    }, MITAD);
  }

  function detener() {
    clearInterval(reloj);
    reloj = null;
    if (pausa) pausa.textContent = 'Rotar fotos';
  }

  function rotar() {
    clearInterval(reloj);
    reloj = setInterval(function () { if (!document.hidden) poner(otro(), true); }, CADA);
    if (pausa) pausa.textContent = 'Pausar';
  }

  function elegir(t) {
    detener();
    guardar(t);
    poner(t, true);
  }

  elegibles.forEach(function (b) { b.addEventListener('click', function () { elegir(b.dataset.poner); }); });
  alternadores.forEach(function (b) { b.addEventListener('click', function () { elegir(otro()); }); });
  if (pausa) pausa.addEventListener('click', function () { if (reloj) detener(); else rotar(); });

  // La rotación se detiene apenas la persona empieza a leer o a navegar.
  addEventListener('keydown', function (e) { if (e.key === 'Tab' && reloj) detener(); });
  addEventListener('scroll', function () { if (scrollY > 80 && reloj) detener(); }, { passive: true });

  var guardado = leer();
  if (guardado !== 'dia' && guardado !== 'noche') guardado = null;
  poner(guardado || (matchMedia('(prefers-color-scheme: dark)').matches ? 'noche' : 'dia'), false);
  if (guardado || quieto.matches || location.hash) detener(); else rotar();

  // Enlaces internos (menú, «Ir al contenido»): desplazamiento suave hecho aquí y no con CSS, que choca con ScrollTrigger.
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    var destino = a && a.hash.length > 1 && document.getElementById(a.hash.slice(1));
    if (!destino || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    destino.scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth' });
    history.pushState(null, '', a.hash);
    if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1');
    destino.focus({ preventScroll: true });
  });

  // Deja listo el otro tema para que el primer giro no muestre letras ni texturas cargando.
  addEventListener('load', function () {
    if (document.fonts) ['400 1em Anton', '700 1em Figtree', '700 1em Archivo'].forEach(function (f) { document.fonts.load(f); });
    new Image().src = 'img/madera.webp';
  });

  // Párpados del emblema de ARGOS, para el umbral y para el ojo del cierre (argos.js los usa con window.Parpados).
  // Cada ojo trae en data-l y data-r sus comisuras y en data-h cuánto se aleja su contorno de la línea de cierre,
  // arriba y abajo. abrir(ojo, 0..1) lleva el borde de cada párpado desde esa línea (cerrado) hasta fuera del ojo
  // (abierto); cada párpado son dos facetas, como el resto del emblema.
  var limitar = function (v) { return Math.min(1, Math.max(0, v)); };
  var suave = function (t) { return t * t * (3 - 2 * t); };
  var f = function (v) { return Math.round(v * 10) / 10; };
  var pt = function (q) { return f(q[0]) + ',' + f(q[1]); };
  var entre = function (u, v, t) { return [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; };
  var preparar = function (svg) {
    return Array.prototype.map.call(svg.querySelectorAll('.parpados'), function (g) {
      var l = g.dataset.l.split(' ').map(Number), r = g.dataset.r.split(' ').map(Number), h = g.dataset.h.split(' ').map(Number);
      var dx = r[0] - l[0], dy = r[1] - l[1], largo = Math.hypot(dx, dy);
      var de = function (s) { return g.querySelector(s); };
      var m = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2];
      return {
        central: g.classList.contains('central'), l: l, r: r, a: h[0], b: h[1], m: m, n: [-dy / largo, dx / largo],
        lejos: 4 * Math.max(h[0], h[1]) + 40, ultimo: -1,
        // posición en la ronda de ojitos, desde arriba y en el sentido del reloj
        ronda: ((Math.atan2(m[0] - 590, -(m[1] - 444)) / (2 * Math.PI)) + 1.02) % 1,
        tapas: [[de('.sup.izq'), de('.sup.der')], [de('.inf.izq'), de('.inf.der')]],
        lineas: [de('.pestana.sup'), de('.pestana.inf')]
      };
    });
  };
  var abrir = function (o, abierto) {
    abierto = Math.round(suave(limitar(abierto)) * 500) / 500;
    if (abierto === o.ultimo) return;   // sin cambios, no se toca el SVG
    o.ultimo = abierto;
    var cerrado = .12 * o.b;
    [-(2 * o.a + 14), 2 * o.b + 14].forEach(function (fuera, i) {
      var off = cerrado + (fuera - cerrado) * abierto;
      var c = [o.m[0] + o.n[0] * off, o.m[1] + o.n[1] * off];
      var medio = entre(entre(o.l, c, .5), entre(c, o.r, .5), .5);
      var s = (i ? 1 : -1) * o.lejos, lejos = function (q) { return [q[0] + o.n[0] * s, q[1] + o.n[1] * s]; };
      o.lineas[i].setAttribute('d', 'M' + pt(o.l) + ' Q' + pt(c) + ' ' + pt(o.r));
      o.tapas[i][0].setAttribute('d', 'M' + pt(o.l) + ' Q' + pt(entre(o.l, c, .5)) + ' ' + pt(medio) + ' L' + pt(lejos(medio)) + ' L' + pt(lejos(o.l)) + 'Z');
      o.tapas[i][1].setAttribute('d', 'M' + pt(medio) + ' Q' + pt(entre(c, o.r, .5)) + ' ' + pt(o.r) + ' L' + pt(lejos(o.r)) + ' L' + pt(lejos(medio)) + 'Z');
    });
  };
  window.Parpados = { preparar: preparar, abrir: abrir };

  // Umbral de ARGOS, ligado al scroll. Solo se escriben variables CSS y los párpados; el resto lo hace estilos.css.
  var umbral = document.querySelector('.umbral');
  if (umbral && !quieto.matches) {
    var tramo = function (v, desde, largo) { return limitar((v - desde) / largo); };
    var ojos = preparar(umbral);

    // Silueta del emblema (contorno en el viewBox 1181 x 888), para que el panel nazca con la forma y el tamaño del ojo.
    var CONTORNO = [[590, 2], [916, 118], [1009, 220], [1100, 289], [1136, 335], [1175, 444], [1125, 606], [1022, 675], [926, 780],
      [590, 886], [254, 780], [158, 675], [55, 606], [5, 444], [44, 335], [80, 289], [171, 220], [264, 118]];
    var svgOjo = umbral.querySelector('.ojo');
    var fijo = umbral.querySelector('.umbral-fijo');
    var geo = null;   // medidas sin transformar; se rehacen al cambiar el tamaño o el tema
    var medirGeo = function () {
      var antes = svgOjo.style.transform;
      svgOjo.style.transform = 'none';
      var f = fijo.getBoundingClientRect(), r = svgOjo.getBoundingClientRect();
      svgOjo.style.transform = antes;
      var b = parseFloat(getComputedStyle(umbral).getPropertyValue('--borde-panel')) || 0;
      var W = f.width - 2 * b, H = f.height - b;
      geo = { b: b, W: W, H: H, w: r.width, h: r.height, cx: r.left - f.left + r.width * .499, cy: r.top - f.top + r.height / 2 };
      geo.S = Math.min(W / r.width, H / r.height);   // el ojo entero cabe justo en el panel
      geo.dy = b + H / 2 - geo.cy;                   // y queda centrado en él
      umbral.style.setProperty('--escala-final', geo.S.toFixed(4));
    };
    var olvidar = function () { geo = null; };
    addEventListener('resize', olvidar);
    new MutationObserver(olvidar).observe(raiz, { attributes: true, attributeFilter: ['data-color'] });
    if (document.fonts) document.fonts.ready.then(olvidar);

    // Punto donde el rayo desde c en dirección d corta el borde de la caja [0, W] x [0, H].
    var alBorde = function (c, d, W, H) {
      var t = Infinity;
      if (d[0] > 0) t = Math.min(t, (W - c[0]) / d[0]); else if (d[0] < 0) t = Math.min(t, -c[0] / d[0]);
      if (d[1] > 0) t = Math.min(t, (H - c[1]) / d[1]); else if (d[1] < 0) t = Math.min(t, -c[1] / d[1]);
      return [c[0] + d[0] * t, c[1] + d[1] * t];
    };
    // Corte del rayo c + t·u (t > 0) con el segmento a–b, o null.
    var cruce = function (c, u, a, b) {
      var e = [b[0] - a[0], b[1] - a[1]], den = u[0] * e[1] - u[1] * e[0];
      if (Math.abs(den) < 1e-9) return null;
      var w = [a[0] - c[0], a[1] - c[1]];
      var t = (w[0] * e[1] - w[1] * e[0]) / den, s = (w[0] * u[1] - w[1] * u[0]) / den;
      return t > 0 && s >= 0 && s <= 1 ? [a[0] + e[0] * s, a[1] + e[1] * s] : null;
    };
    // Polígono del panel: la silueta del ojo (tamaño k, centro bajado dy) que se abre hacia el rectángulo según «abre».
    var forma = function (k, dy, abre) {
      var g = geo, W = g.W, H = g.H;
      var c = [g.cx - g.b, g.cy + dy - g.b], w = g.w * k, h = g.h * k;
      var pts = CONTORNO.map(function (v) { return [c[0] + (v[0] / 1181 - .499) * w, c[1] + (v[1] / 888 - .5) * h]; });
      // Las esquinas del panel se agregan sobre el contorno, para que el polígono termine siendo el rectángulo completo.
      [[0, 0], [W, 0], [W, H], [0, H]].forEach(function (q) {
        var u = [q[0] - c[0], q[1] - c[1]];
        for (var i = 0; i < pts.length; i++) {
          var p = cruce(c, u, pts[i], pts[(i + 1) % pts.length]);
          if (p) { pts.splice(i + 1, 0, p); break; }
        }
      });
      return 'polygon(' + pts.map(function (p) {
        var q = alBorde(c, [p[0] - c[0], p[1] - c[1]], W, H);
        return (p[0] + (q[0] - p[0]) * abre).toFixed(1) + 'px ' + (p[1] + (q[1] - p[1]) * abre).toFixed(1) + 'px';
      }).join(',') + ')';
    };

    // El ojo no sigue al scroll al pixel: lo persigue con un pequeño retardo (yS), así los saltos de la rueda del mouse
    // se ven como un movimiento continuo. El retardo tiene tope para que el panel ya esté completo al soltarse el umbral.
    var pendiente = false, yS = null, antes = 0;
    var medir = function (ahora) {
      pendiente = false;
      ahora = ahora || performance.now();
      var y = scrollY, caja = umbral.getBoundingClientRect();
      var recorre = caja.height - innerHeight;
      if (caja.bottom < -50 || caja.top > innerHeight + 50) { yS = y; antes = 0; return; }   // fuera de pantalla no hay nada que mover
      if (yS === null) yS = y;
      var dt = antes ? Math.min(.05, (ahora - antes) / 1000) : 1 / 60;
      yS += (y - yS) * (1 - Math.exp(-dt / .11));
      var tope = .06 * Math.max(recorre, 0);
      yS = Math.min(y + tope, Math.max(y - tope, yS));
      if (Math.abs(y - yS) < .25) yS = y;
      var arriba = caja.top + y - yS;   // dónde estaría el umbral con el scroll suavizado
      var p = recorre > 0 ? limitar(-arriba / recorre) : 0;
      umbral.style.setProperty('--p', p.toFixed(4));
      var e = limitar((innerHeight - arriba) / innerHeight);
      umbral.style.setProperty('--e', e.toFixed(4));
      var abre = tramo(e, .2, .6);
      var s = tramo(p, .3, .62);
      // Al llegar se abre el ojo central y luego, en ronda, los ojitos; al salir se cierran los ojitos y al final el central.
      ojos.forEach(function (o) {
        abrir(o, o.central
          ? Math.min(tramo(abre, 0, .7), 1 - tramo(s, .25, .4))
          : Math.min(tramo(abre, .45 + o.ronda * .35, .2), 1 - tramo(s, .02 + o.ronda * .12, .14)));
      });

      // Salida: el ojo crece hasta caber en el panel y baja a su centro; el panel celeste nace detrás con su misma silueta
      // y tamaño. Cuando el ojo se funde, la silueta queda sola y se abre hasta ser el panel completo.
      if (!geo) medirGeo();
      var crece = suave(tramo(s, 0, .72));
      var k = 1 + crece * (geo.S - 1), dy = geo.dy * crece;
      umbral.style.setProperty('--crece', crece.toFixed(4));
      umbral.style.setProperty('--dy', dy.toFixed(1) + 'px');
      var funde = tramo(s, .6, .2);
      umbral.style.setProperty('--funde', funde.toFixed(4));
      // Mientras el ojo se ve, la silueta va un 2 % más chica para que no asome un borde celeste alrededor.
      umbral.style.setProperty('--forma', s > 0 ? forma(k * (.98 + .02 * funde), dy, suave(tramo(s, .74, .26))) : 'circle(0px at 50% 50%)');
      // Mientras falte camino, se sigue en el próximo cuadro.
      if (yS !== y) { antes = ahora; pedir(); } else antes = 0;
    };
    var pedir = function () { if (!pendiente) { pendiente = true; requestAnimationFrame(medir); } };
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    medir();
  }
})();
