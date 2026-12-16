/* CTVS · Clase 4 · Gloz Studio
   Sin librerías. Si este archivo falla, la página se ve completa:
   los estados ocultos dependen de la clase .js-ok, que pone este script.
   Cada módulo corre dentro de safe() para que un error no detenga a los demás. */
(function () {
  'use strict';

  var safe = function (fn) {
    try { fn(); } catch (e) { if (window.console) console.warn('[clase-4]', e); }
  };
  var all = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var one = function (sel, ctx) { return (ctx || document).querySelector(sel); };

  document.documentElement.classList.add('js-ok');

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
    var store = guardado('ctvs-clase4-crono');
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

  /* ---------- Pestañas genéricas (tres caminos, primer mensaje) ---------- */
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


  /* Copiar al portapapeles, con respaldo para navegadores sin permiso */
  var copiar = function (texto) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(texto);
    return new Promise(function (ok, mal) {
      var ta = document.createElement('textarea');
      ta.value = texto;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var hecho = false;
      try { hecho = document.execCommand('copy'); } catch (e) { hecho = false; }
      document.body.removeChild(ta);
      if (hecho) { ok(); } else { mal(); }
    });
  };
  var avisar = function (el, txt) {
    if (!el) return;
    el.textContent = txt;
    window.clearTimeout(el._t);
    el._t = window.setTimeout(function () { el.textContent = ''; }, 3500);
  };

  /* ---------- 1. Plantilla mensual: ejemplo o en blanco, y copia de la estructura ---------- */
  safe(function () {
    var box = one('[data-plantilla]');
    if (!box) return;
    var modos = all('[data-pl-modo]', box);
    var msg = one('[data-pl-msg]', box);

    modos.forEach(function (b) {
      b.addEventListener('click', function () {
        marcar(modos, b);
        box.classList.toggle('is-blanco', b.getAttribute('data-pl-modo') === 'blanco');
      });
    });

    one('[data-pl-copiar]', box).addEventListener('click', function () {
      var lineas = ['PLANTILLA MENSUAL DE CAMPAÑA', ''];
      all('.campo dt', box).forEach(function (dt, i) {
        var nombre = dt.textContent.replace(/^\s*\d+/, '').trim();
        lineas.push((i + 1) + '. ' + nombre + ': ');
      });
      lineas.push('', 'REGISTRO DE MODIFICACIONES', 'Fecha | ¿Qué se modificó? | Observaciones', ' | | ');
      copiar(lineas.join('\n')).then(function () {
        avisar(msg, 'Estructura copiada. Pegala en Excel, Sheets, Word, Docs o donde prefieras.');
      }, function () {
        avisar(msg, 'Tu navegador no dejó copiar. Podés copiar los títulos de la plantilla a mano.');
      });
    });
  });

  /* ---------- Botones que copian el texto de otro elemento (data-copiar="id") ---------- */
  safe(function () {
    all('[data-copiar]').forEach(function (btn) {
      var fuente = document.getElementById(btn.getAttribute('data-copiar'));
      var msg = one('[data-copiar-msg]', btn.parentNode);
      if (!fuente) return;
      btn.addEventListener('click', function () {
        copiar(fuente.textContent.trim()).then(function () {
          avisar(msg, 'Copiado.');
        }, function () {
          avisar(msg, 'No se pudo copiar: seleccioná el texto a mano.');
        });
      });
    });
  });

  /* ---------- 2. Demostración guiada de siete pasos ---------- */
  safe(function () {
    var box = one('[data-guia]');
    if (!box) return;
    var pasos = all('[data-guia-ir]', box);
    var n = one('[data-guia-n]', box);
    var prev = one('[data-guia-prev]', box);
    var next = one('[data-guia-next]', box);
    var actual = 1;

    function ir(i) {
      actual = Math.max(1, Math.min(pasos.length, i));
      box.setAttribute('data-paso', String(actual));
      pasos.forEach(function (p, k) {
        if (k + 1 === actual) { p.setAttribute('aria-current', 'step'); } else { p.removeAttribute('aria-current'); }
        p.classList.toggle('is-hecho', k + 1 < actual);
      });
      n.textContent = actual;
      prev.disabled = actual === 1;
      next.textContent = actual === pasos.length ? 'Volver al inicio' : 'Siguiente paso';
    }

    pasos.forEach(function (p) {
      p.addEventListener('click', function () { ir(Number(p.getAttribute('data-guia-ir'))); });
    });
    prev.addEventListener('click', function () { ir(actual - 1); });
    next.addEventListener('click', function () { ir(actual === pasos.length ? 1 : actual + 1); });
    ir(1);
  });

  /* ---------- 4 y 5. Filtros de bandeja y de etiquetas ---------- */
  safe(function () {
    all('[data-filtro-box]').forEach(function (box) {
      var btns = all('[data-filtro]', box);
      var items = all('[data-f]', box);
      var cuenta = one('[data-filtro-cuenta]', box);

      function filtrar(clave) {
        var visibles = 0;
        items.forEach(function (it) {
          var si = clave === 'todos' || it.getAttribute('data-f') === clave;
          it.hidden = !si;
          if (si) visibles++;
        });
        btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filtro') === clave ? 'true' : 'false'); });
        if (cuenta) cuenta.textContent = visibles + (visibles === 1 ? ' conversación' : ' conversaciones') + (clave === 'todos' ? ' en total' : ' con este filtro');
      }

      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          var clave = b.getAttribute('data-filtro');
          /* Tocar de nuevo una etiqueta activa vuelve a mostrar todas */
          filtrar(b.getAttribute('aria-pressed') === 'true' && clave !== 'todos' ? 'todos' : clave);
        });
      });
      filtrar('todos');
    });
  });

  /* ---------- 7. Visor de estados: avanza solo y con toques ---------- */
  safe(function () {
    var box = one('[data-estados]');
    if (!box) return;
    var estados = all('[data-estado]', box);
    var segs = all('[data-seg]', box);
    var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var actual = 0;

    function ver(i) {
      actual = (i + estados.length) % estados.length;
      estados.forEach(function (e, k) { e.classList.toggle('is-on', k === actual); });
      segs.forEach(function (s, k) {
        s.classList.remove('is-on');
        s.classList.toggle('is-visto', k < actual);
      });
      /* Reinicia la animación de la barra activa */
      void segs[actual].offsetWidth;
      segs[actual].classList.add('is-on');
    }

    if (!quieto) {
      segs.forEach(function (s, k) {
        s.addEventListener('animationend', function () { if (k === actual) ver(actual + 1); });
      });
    }
    one('[data-estado-prev]', box).addEventListener('click', function () { ver(actual - 1); });
    one('[data-estado-next]', box).addEventListener('click', function () { ver(actual + 1); });
    ver(0);
  });
})();
