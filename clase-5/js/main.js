/* CTVS · Clase 5 · Gloz Studio
   Sin librerías. Si este archivo falla, la página se ve completa:
   los estados ocultos dependen de la clase .js-ok, que pone este script.
   Cada módulo corre dentro de safe() para que un error no detenga a los demás. */
(function () {
  'use strict';

  var safe = function (fn) {
    try { fn(); } catch (e) { if (window.console) console.warn('[clase-5]', e); }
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
    var store = guardado('ctvs-clase5-crono');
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

  /* ---------- Pestañas (pasos RASTREO, disponibilidad de Meta AI) ----------
     Cada lista guarda su función elegir() para que los enlaces y los botones
     anterior/siguiente puedan abrir un panel concreto. */
  safe(function () {
    all('[data-tabs]').forEach(function (lista) {
      var tabs = all('[role="tab"]', lista);
      var paneles = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
      var box = lista.closest('[data-tabs-box]');
      var prev = box && one('[data-tab-prev]', box);
      var next = box && one('[data-tab-next]', box);
      var actual = 0;

      function elegir(i, foco) {
        actual = i;
        tabs.forEach(function (t, k) {
          var si = k === i;
          t.setAttribute('aria-selected', si ? 'true' : 'false');
          t.tabIndex = si ? 0 : -1;
          paneles[k].hidden = !si;
        });
        if (foco) tabs[i].focus();
        if (prev) prev.disabled = i === 0;
        if (next) next.textContent = i === tabs.length - 1 ? 'Volver al primer paso' : 'Siguiente paso';
      }
      lista._elegir = function (id) {
        var i = paneles.findIndex(function (p) { return p.id === id; });
        if (i > -1) elegir(i, false);
        return i > -1;
      };

      /* Al pasar de paso desde abajo, se vuelve al inicio del panel */
      function irA(i) {
        elegir(i, false);
        var arriba = lista.getBoundingClientRect().top;
        if (arriba < 0) lista.scrollIntoView({ block: 'start' });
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
      if (prev) prev.addEventListener('click', function () { irA(Math.max(0, actual - 1)); });
      if (next) next.addEventListener('click', function () { irA(actual === tabs.length - 1 ? 0 : actual + 1); });
      elegir(0, false);
    });
  });

  /* ---------- Las letras de RASTREO abren su paso en el explorador ---------- */
  safe(function () {
    var abrirPaso = function (id) {
      var ok = false;
      all('[data-tabs]').forEach(function (l) { if (l._elegir && l._elegir(id)) ok = true; });
      return ok;
    };
    all('.rastreo__card').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href').slice(1);
        if (!abrirPaso(id)) return;
        e.preventDefault();
        var destino = one('#pasos .explora');
        if (destino) destino.scrollIntoView({ block: 'start' });
        if (window.history && history.replaceState) history.replaceState(null, '', '#' + id);
      });
    });
    if (location.hash) abrirPaso(location.hash.slice(1));
  });

  /* ---------- Botones que copian el texto de otro elemento (data-copiar="id") ---------- */
  safe(function () {
    all('[data-copiar]').forEach(function (btn) {
      var fuente = document.getElementById(btn.getAttribute('data-copiar'));
      var msg = one('[data-copiar-msg]', btn.parentNode);
      if (!fuente) return;
      btn.addEventListener('click', function () {
        copiar(fuente.textContent.replace(/\s+/g, ' ').trim()).then(function () {
          avisar(msg, 'Copiado.');
        }, function () {
          avisar(msg, 'No se pudo copiar: seleccioná el texto a mano.');
        });
      });
    });
  });

  /* ---------- 4. Armador del prompt: el problema se inserta en el pedido ---------- */
  safe(function () {
    var box = one('[data-armador]');
    if (!box) return;
    var entrada = one('[data-armador-in]', box);
    var salida = one('[data-armador-out]', box);
    var vacio = salida.textContent;
    entrada.addEventListener('input', function () {
      var txt = entrada.value.replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '');
      salida.textContent = txt || vacio;
    });
  });

  /* ---------- Imprimir solo una parte (ficha o checklist) ---------- */
  safe(function () {
    var limpiar = function () { document.body.removeAttribute('data-imprimir'); };
    window.addEventListener('afterprint', limpiar);
    all('[data-imprimir]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.body.setAttribute('data-imprimir', btn.getAttribute('data-imprimir'));
        window.print();
        window.setTimeout(limpiar, 1000);
      });
    });
  });

  /* ---------- 5. Ficha de diagnóstico: se guarda, se copia y se borra ---------- */
  safe(function () {
    var box = one('[data-ficha]');
    if (!box) return;
    var store = guardado('ctvs-clase5-ficha');
    var datos = store.leer();
    var campos = all('[data-ficha]', box).filter(function (c) { return c !== box; });
    var msg = one('[data-ficha-msg]', box);

    campos.forEach(function (c) {
      var k = c.getAttribute('data-ficha');
      if (typeof datos[k] === 'string') c.value = datos[k];
      c.addEventListener(c.tagName === 'SELECT' ? 'change' : 'input', function () {
        datos[k] = c.value;
        store.escribir(datos);
      });
    });

    one('[data-ficha-copiar]', box).addEventListener('click', function () {
      var lineas = ['FICHA DE DIAGNÓSTICO · MÉTODO RASTREO', ''];
      campos.forEach(function (c) {
        var k = c.getAttribute('data-ficha');
        if (/e$/.test(k) && /^hip/.test(k)) return; /* el estado va junto a su hipótesis */
        var valor = c.value.trim();
        if (/^hip\d$/.test(k)) {
          var est = one('[data-ficha="' + k + 'e"]', box);
          lineas.push(c.getAttribute('data-lbl') + ': ' + valor + (valor && est ? ' (' + est.value + ')' : ''));
        } else {
          lineas.push(c.getAttribute('data-lbl') + ': ' + valor);
        }
      });
      copiar(lineas.join('\n')).then(function () {
        avisar(msg, 'Ficha copiada. Pegala en tu plantilla de seguimiento de la Clase 4 o donde prefieras.');
      }, function () {
        avisar(msg, 'Tu navegador no dejó copiar. Podés imprimir la ficha o copiar los textos a mano.');
      });
    });

    confirmarDoble(one('[data-ficha-borrar]', box), function () {
      datos = {};
      store.escribir(datos);
      campos.forEach(function (c) { c.value = c.tagName === 'SELECT' ? c.options[0].value : ''; });
      avisar(msg, 'Ficha en blanco, lista para un nuevo diagnóstico.');
    });
  });

  /* ---------- 6. Checklist diario: casillas guardadas y avance ---------- */
  safe(function () {
    var box = one('[data-diario]');
    if (!box) return;
    var store = guardado('ctvs-clase5-diario');
    var datos = store.leer();
    var checks = all('[data-diario-k]', box);
    var n = one('[data-diario-n]', box);
    var total = one('[data-diario-total]', box);
    var barra = one('[data-diario-barra]', box);
    var ok = one('[data-diario-ok]', box);

    function pintar() {
      var hechos = checks.filter(function (c) { return c.checked; }).length;
      n.textContent = hechos;
      total.textContent = checks.length;
      barra.style.setProperty('--p', (hechos / checks.length).toFixed(3));
      ok.hidden = hechos !== checks.length;
    }

    checks.forEach(function (c) {
      var k = c.getAttribute('data-diario-k');
      c.checked = datos[k] === true;
      c.addEventListener('change', function () {
        datos[k] = c.checked;
        store.escribir(datos);
        pintar();
      });
    });

    confirmarDoble(one('[data-diario-reset]', box), function () {
      datos = {};
      store.escribir(datos);
      checks.forEach(function (c) { c.checked = false; });
      pintar();
    });

    pintar();
  });
})();
