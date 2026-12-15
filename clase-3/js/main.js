/* CTVS · Clase 3 · Gloz Studio
   Sin librerías. Si este archivo falla, la página se ve completa:
   los estados ocultos dependen de la clase .js-ok, que pone este script.
   Cada módulo corre dentro de safe() para que un error no detenga a los demás. */
(function () {
  'use strict';

  var safe = function (fn) {
    try { fn(); } catch (e) { if (window.console) console.warn('[clase-3]', e); }
  };
  var all = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var one = function (sel, ctx) { return (ctx || document).querySelector(sel); };

  document.documentElement.classList.add('js-ok');

  /* Números con punto de miles, como en el material (₡15.000) */
  var miles = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var colones = function (n) { return '₡' + miles(n); };
  var dosDig = function (n) { return (n < 10 ? '0' : '') + n; };
  var mmss = function (ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    return dosDig(Math.floor(s / 60)) + ':' + dosDig(s % 60);
  };

  /* Guardado local: solo en este navegador. Si el navegador lo bloquea, todo sigue funcionando sin guardar. */
  var guardado = function (clave) {
    return {
      leer: function () {
        try { return JSON.parse(window.localStorage.getItem(clave)) || {}; } catch (e) { return {}; }
      },
      escribir: function (datos) {
        try { window.localStorage.setItem(clave, JSON.stringify(datos)); } catch (e) { /* sin guardado */ }
      }
    };
  };

  /* Botón que pide un segundo toque antes de una acción que borra algo */
  var confirmarDoble = function (btn, accion) {
    var original = btn.textContent;
    var timer = null;
    btn.addEventListener('click', function () {
      if (btn.getAttribute('data-armado') === '1') {
        window.clearTimeout(timer);
        btn.removeAttribute('data-armado');
        btn.textContent = original;
        accion();
        return;
      }
      btn.setAttribute('data-armado', '1');
      btn.textContent = '¿Seguro? Tocá de nuevo';
      timer = window.setTimeout(function () {
        btn.removeAttribute('data-armado');
        btn.textContent = original;
      }, 3500);
    });
  };

  /* Marca un botón de un grupo como elegido (aria-pressed) */
  var marcar = function (btns, elegido) {
    btns.forEach(function (b) { b.setAttribute('aria-pressed', b === elegido ? 'true' : 'false'); });
  };

  /* ---------- Aparición de bloques marcados con data-reveal ---------- */
  var alAparecer = function (el, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { fn(); io.disconnect(); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(el);
  };

  safe(function () {
    all('[data-reveal]').forEach(function (el) {
      alAparecer(el, function () { el.classList.add('is-in'); });
    });
  });

  /* ---------- Barra fija: sección actual, progreso e índice ---------- */
  safe(function () {
    var barra = one('[data-barra]');
    var portada = one('.portada');
    if (!barra || !portada) return;

    var secciones = all('[data-seccion]');
    var num = one('[data-barra-num]');
    var tit = one('[data-barra-tit]');
    var prog = one('[data-progreso]');
    var btn = one('[data-indice-btn]');
    var indice = one('[data-indice]');
    var enlaces = all('a', indice);
    var actual = null;
    var ticking = false;

    function actualizar() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset;
      var visible = y > portada.offsetHeight - 120 || btn.getAttribute('aria-expanded') === 'true';
      barra.classList.toggle('is-visible', visible);

      var max = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);

      var linea = window.innerHeight * 0.35;
      var nueva = secciones[0];
      secciones.forEach(function (s) {
        if (s.getBoundingClientRect().top <= linea) nueva = s;
      });
      if (nueva !== actual) {
        actual = nueva;
        num.textContent = nueva.getAttribute('data-seccion');
        tit.textContent = nueva.getAttribute('data-titulo');
        enlaces.forEach(function (a) {
          a.classList.toggle('is-actual', a.getAttribute('href') === '#' + nueva.id);
        });
      }
    }

    function alScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(actualizar);
      }
    }

    function abrir(si) {
      btn.setAttribute('aria-expanded', si ? 'true' : 'false');
      indice.hidden = !si;
      if (si) {
        var a = one('a.is-actual', indice) || enlaces[0];
        if (a) a.focus({ preventScroll: true });
      }
      actualizar();
    }

    btn.addEventListener('click', function () {
      abrir(btn.getAttribute('aria-expanded') !== 'true');
    });
    enlaces.forEach(function (a) {
      a.addEventListener('click', function () { abrir(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !indice.hidden) { abrir(false); btn.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!indice.hidden && !barra.contains(e.target)) abrir(false);
    });

    window.addEventListener('scroll', alScroll, { passive: true });
    window.addEventListener('resize', alScroll);
    actualizar();
  });

  /* ---------- Cronómetro de la clase ---------- */
  safe(function () {
    var crono = one('[data-crono]');
    if (!crono) return;

    var TOTAL = (Number(crono.getAttribute('data-crono-total')) || 90) * 60 * 1000;
    var store = guardado('ctvs-clase3-crono');
    var estado = store.leer();
    estado.acumulado = Number(estado.acumulado) || 0;
    estado.inicio = Number(estado.inicio) || 0;
    estado.corriendo = !!estado.corriendo;

    var tiempo = one('[data-crono-tiempo]', crono);
    var ahora = one('[data-crono-ahora]', crono);
    var play = one('[data-crono-play]', crono);
    var reset = one('[data-crono-reset]', crono);
    var aguja = one('[data-crono-aguja]', crono);
    var tramos = all('[data-crono-barra] span', crono);
    var filas = all('[data-agenda] li', crono);
    var chip = one('[data-crono-chip]');
    var chipTxt = one('[data-crono-chip-txt]');
    var intervalo = null;

    var bloques = filas.map(function (li) {
      return {
        desde: Number(li.getAttribute('data-min')) * 60000,
        hasta: (Number(li.getAttribute('data-min')) + Number(li.getAttribute('data-dur'))) * 60000,
        nombre: one('a', li).textContent
      };
    });

    function transcurrido() {
      return estado.acumulado + (estado.corriendo ? Date.now() - estado.inicio : 0);
    }

    function pintar() {
      var ms = transcurrido();
      var empezado = ms > 0 || estado.corriendo;
      var idx = -1;
      bloques.forEach(function (b, i) { if (ms >= b.desde && ms < b.hasta) idx = i; });
      var terminado = ms >= TOTAL;

      tiempo.textContent = mmss(ms);
      crono.classList.toggle('is-activo', empezado);
      aguja.style.setProperty('--x', (Math.min(1, ms / TOTAL) * 100).toFixed(3) + '%');

      tramos.forEach(function (t, i) {
        t.classList.toggle('is-hecho', empezado && (terminado || i < idx));
        t.classList.toggle('is-ahora', empezado && i === idx);
      });
      filas.forEach(function (li, i) {
        li.classList.toggle('is-hecho', empezado && (terminado || i < idx));
        li.classList.toggle('is-ahora', empezado && i === idx);
      });

      if (!empezado) {
        ahora.textContent = 'Cronómetro detenido';
      } else if (terminado || idx < 0) {
        ahora.innerHTML = '<strong>Tiempo de la clase cumplido.</strong>';
      } else {
        var b = bloques[idx];
        ahora.innerHTML = (estado.corriendo ? 'Ahora: ' : 'En pausa: ') + '<strong></strong> · quedan ' + mmss(b.hasta - ms) + ' de este bloque';
        one('strong', ahora).textContent = (idx + 1) + '. ' + b.nombre;
      }

      play.textContent = estado.corriendo ? 'Pausar' : (empezado ? 'Continuar' : 'Iniciar');

      chip.hidden = !empezado;
      chip.classList.toggle('is-pausa', !estado.corriendo);
      chipTxt.textContent = mmss(ms) + (terminado || idx < 0 ? ' · fin' : ' · bloque ' + (idx + 1) + '/' + bloques.length);
      chip.setAttribute('aria-label', 'Cronómetro de la clase: ' + mmss(ms) + (estado.corriendo ? '' : ', en pausa'));
    }

    function marchar() {
      window.clearInterval(intervalo);
      intervalo = estado.corriendo ? window.setInterval(pintar, 1000) : null;
    }

    play.addEventListener('click', function () {
      if (estado.corriendo) {
        estado.acumulado = transcurrido();
        estado.corriendo = false;
      } else {
        estado.inicio = Date.now();
        estado.corriendo = true;
      }
      store.escribir(estado);
      marchar();
      pintar();
    });

    confirmarDoble(reset, function () {
      estado = { acumulado: 0, inicio: 0, corriendo: false };
      store.escribir(estado);
      marchar();
      pintar();
    });

    marchar();
    pintar();
  });

  /* ---------- Pestañas genéricas (ciclo, panel de métricas, flujo de mejoras) ---------- */
  safe(function () {
    all('[data-tabs]').forEach(function (lista) {
      var tabs = all('[role="tab"]', lista);
      var paneles = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });

      function elegir(i, foco) {
        tabs.forEach(function (t, k) {
          var si = k === i;
          t.setAttribute('aria-selected', si ? 'true' : 'false');
          t.tabIndex = si ? 0 : -1;
          paneles[k].hidden = !si;
        });
        if (foco) tabs[i].focus();
      }

      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { elegir(i, false); });
        t.addEventListener('keydown', function (e) {
          var n = null;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % tabs.length;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
          if (e.key === 'Home') n = 0;
          if (e.key === 'End') n = tabs.length - 1;
          if (n !== null) { e.preventDefault(); elegir(n, true); }
        });
      });
      elegir(0, false);
    });
  });

  /* ---------- 2. Comparación en barras de los tres ejemplos ---------- */
  safe(function () {
    var box = one('[data-barras3]');
    if (!box) return;
    var btns = all('[data-b3]', box);
    var filas = all('.barras3__fila', box);
    var nota = one('[data-b3-nota]', box);
    var notas = {
      gasto: 'Las tres campañas invirtieron lo mismo: ₡15.000.',
      conv: 'Con la misma inversión, el Ejemplo 1 consigue 15 veces más conversaciones que el Ejemplo 3.',
      costo: 'Cada conversación del Ejemplo 3 cuesta ₡7.500: quince veces más que en el Ejemplo 1.'
    };

    function elegir(clave) {
      var max = Math.max.apply(null, filas.map(function (f) { return Number(f.getAttribute('data-' + clave)); }));
      filas.forEach(function (f) {
        var v = Number(f.getAttribute('data-' + clave));
        one('b', f).style.setProperty('--w', max > 0 ? (v / max).toFixed(3) : 0);
        one('[data-b3-val]', f).textContent = clave === 'conv' ? v : colones(v);
      });
      nota.textContent = notas[clave];
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-b3') === clave ? 'true' : 'false'); });
    }

    btns.forEach(function (b) {
      b.addEventListener('click', function () { elegir(b.getAttribute('data-b3')); });
    });
    elegir('conv');
  });

  /* ---------- 2. Calculadora: costo por conversación ---------- */
  safe(function () {
    var box = one('[data-costo]');
    if (!box) return;
    var gasto = one('[data-costo-gasto]', box);
    var conv = one('[data-costo-conv]', box);
    var res = one('[data-costo-res]', box);
    function pintar() {
      var g = Number(gasto.value);
      var c = Number(conv.value);
      res.textContent = g >= 0 && c > 0 ? colones(g / c) : '—';
    }
    gasto.addEventListener('input', pintar);
    conv.addEventListener('input', pintar);
    pintar();
  });

  /* ---------- 4. Comparador de calidad de contactos ---------- */
  safe(function () {
    var box = one('[data-ab]');
    if (!box) return;
    var cards = all('[data-ab-op]', box);
    var fb = one('[data-ab-fb]', box);
    var reset = one('[data-ab-reset]', box);
    var textos = {
      a: 'Elegiste la campaña A: es la que más mensajes trae. Mirá ahora cuántos tenían interés concreto.',
      b: 'Elegiste la campaña B: trae menos mensajes. Mirá ahora cuántos tenían interés concreto.'
    };

    cards.forEach(function (c) {
      c.addEventListener('click', function () {
        if (box.classList.contains('is-revelado')) return;
        marcar(cards, c);
        fb.textContent = textos[c.getAttribute('data-ab-op')];
        box.classList.add('is-revelado');
        reset.hidden = false;
      });
    });
    reset.addEventListener('click', function () {
      marcar(cards, null);
      fb.textContent = '';
      box.classList.remove('is-revelado');
      reset.hidden = true;
      cards[0].focus();
    });
  });

  /* ---------- 5. Evaluador de recomendaciones de Meta ---------- */
  safe(function () {
    all('[data-caso]').forEach(function (caso) {
      var ops = all('[data-op]', caso);
      var fbs = all('[data-fb]', caso);
      ops.forEach(function (b) {
        b.addEventListener('click', function () {
          var op = b.getAttribute('data-op');
          marcar(ops, b);
          fbs.forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-fb') === op); });
        });
      });
    });
  });

  /* ---------- 7. Semáforo de decisiones ---------- */
  safe(function () {
    var box = one('[data-semaforo]');
    if (!box) return;
    var sits = all('[data-sit]', box);
    var cuenta = one('[data-juego-cuenta]', box);
    var reset = one('[data-juego-reset]', box);
    var nombres = { verde: 'Verde', amarillo: 'Amarillo', rojo: 'Rojo' };

    function resumen() {
      var resp = sits.filter(function (s) { return s.classList.contains('is-respondida'); });
      var igual = resp.filter(function (s) { return s.classList.contains('is-coincide'); }).length;
      cuenta.textContent = resp.length
        ? 'Respondiste ' + resp.length + ' de ' + sits.length + ' · ' + igual + (igual === 1 ? ' coincide' : ' coinciden') + ' con el semáforo.'
        : '';
      reset.hidden = !resp.length;
    }

    sits.forEach(function (s) {
      var ops = all('[data-luz]', s);
      var veredicto = one('[data-veredicto]', s);
      var sugerido = s.getAttribute('data-sit');
      ops.forEach(function (b) {
        b.addEventListener('click', function () {
          var luz = b.getAttribute('data-luz');
          var coincide = luz === sugerido;
          marcar(ops, b);
          s.classList.add('is-respondida');
          s.classList.toggle('is-coincide', coincide);
          s.classList.toggle('is-distinto', !coincide);
          veredicto.textContent = coincide
            ? 'Coincide con el semáforo.'
            : 'El semáforo sugiere ' + nombres[sugerido].toLowerCase() + '. Pensá qué dato te llevó a otra decisión.';
          resumen();
        });
      });
    });

    reset.addEventListener('click', function () {
      sits.forEach(function (s) {
        s.classList.remove('is-respondida', 'is-coincide', 'is-distinto');
        marcar(all('[data-luz]', s), null);
        one('[data-veredicto]', s).textContent = '';
      });
      resumen();
    });
  });

  /* ---------- 8. Simulador de presupuesto: 7, 15 y 30 días ---------- */
  safe(function () {
    var box = one('[data-sim3]');
    if (!box) return;
    var dia = one('[data-sim3-dia]', box);
    var salidas = all('[data-sim3-dias]', box);
    function pintar() {
      var d = Number(dia.value);
      var ok = dia.value !== '' && d > 0;
      salidas.forEach(function (el) {
        el.textContent = ok ? colones(d * Number(el.getAttribute('data-sim3-dias'))) : '—';
      });
    }
    dia.addEventListener('input', pintar);
    pintar();
  });
})();
