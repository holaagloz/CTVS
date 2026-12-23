/* CTVS · Clase 6 · Gloz Studio
   Sin librerías. Si este archivo falla, la página se ve completa:
   los estados ocultos dependen de la clase .js-ok, que pone este script.
   Cada módulo corre dentro de safe() para que un error no detenga a los demás. */
(function () {
  'use strict';

  var safe = function (fn) {
    try { fn(); } catch (e) { if (window.console) console.warn('[clase-6]', e); }
  };
  var all = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var one = function (sel, ctx) { return (ctx || document).querySelector(sel); };

  document.documentElement.classList.add('js-ok');

  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var dosDig = function (n) { return (n < 10 ? '0' : '') + n; };
  var mmss = function (ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    return dosDig(Math.floor(s / 60)) + ':' + dosDig(s % 60);
  };
  /* Colones con punto de miles, como en el material: ₡5.750 */
  var colones = function (n) {
    return '₡' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };
  var numero = function (input) {
    var n = Number(input.value);
    return isFinite(n) && n > 0 ? n : 0;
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
  safe(function () {
    var els = all('[data-reveal]');
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    els.forEach(function (el) { io.observe(el); });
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
    var store = guardado('ctvs-clase6-crono');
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

  /* ---------- Pestañas (ejemplos del Módulo 1 y decisiones de presupuesto) ----------
     Cada lista guarda su función _elegir() para que un enlace pueda abrir un panel concreto. */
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
      lista._elegir = function (id) {
        var i = paneles.findIndex(function (p) { return p.id === id; });
        if (i > -1) elegir(i, false);
        return i > -1;
      };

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

    /* Enlaces que abren una pestaña concreta (por ejemplo, del Módulo 4 al ejemplo de Advantage+) */
    var abrirPanel = function (id) {
      var ok = false;
      all('[data-tabs]').forEach(function (l) { if (l._elegir && l._elegir(id)) ok = true; });
      return ok;
    };
    all('[data-abrir-tab]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('data-abrir-tab');
        if (!abrirPanel(id)) return;
        e.preventDefault();
        var box = document.getElementById(id).closest('[data-tabs-box]');
        if (box) box.scrollIntoView({ block: 'start', behavior: reducido ? 'auto' : 'smooth' });
      });
    });
    if (location.hash) abrirPanel(location.hash.slice(1));
  });

  /* ---------- 1. Preguntas antes de modificar: casillas y avance ---------- */
  safe(function () {
    all('[data-check]').forEach(function (box) {
      var checks = all('input[type="checkbox"]', box);
      var n = one('[data-check-n]', box);
      var total = one('[data-check-total]', box);
      var barra = one('[data-check-barra]', box);
      var ok = one('[data-check-ok]', box);
      function pintar() {
        var hechos = checks.filter(function (c) { return c.checked; }).length;
        n.textContent = hechos;
        total.textContent = checks.length;
        barra.style.setProperty('--p', (hechos / checks.length).toFixed(3));
        ok.hidden = hechos !== checks.length;
      }
      checks.forEach(function (c) { c.addEventListener('change', pintar); });
      pintar();
    });
  });

  /* ---------- 2. Una variable por vez ---------- */
  safe(function () {
    var box = one('[data-var]');
    if (!box) return;
    var btns = all('.var6__btn', box);
    var res = one('[data-var-res]', box);
    var inicial = res.innerHTML;

    function pintar() {
      var elegidos = btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })
        .map(function (b) { return b.textContent.toLowerCase(); });
      if (!elegidos.length) {
        res.setAttribute('data-estado', 'ok');
        res.innerHTML = inicial;
      } else if (elegidos.length === 1) {
        res.setAttribute('data-estado', 'bien');
        res.textContent = 'Bien: cambiás solo ' + (elegidos[0] === 'ubicación' ? 'la ' : 'el ') + elegidos[0] + '. Si los resultados cambian, vas a saber qué lo provocó. Registrá la fecha y dejá que la campaña acumule información.';
      } else {
        res.setAttribute('data-estado', 'mal');
        res.textContent = 'Estás cambiando ' + elegidos.length + ' cosas a la vez (' + elegidos.join(', ') + '). Si el resultado cambia, no vas a saber cuál influyó. Elegí la que responde al problema detectado y mantené el resto.';
      }
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
        pintar();
      });
    });
  });

  /* ---------- 3. Conversaciones: marcar dudas y beneficios, uno por uno ---------- */
  safe(function () {
    var box = one('[data-conv]');
    if (!box) return;
    var btn = one('[data-conv-btn]', box);
    var msgs = all('[data-tipo]', box);
    var timers = [];

    function limpiar() {
      timers.forEach(window.clearTimeout);
      timers = [];
      msgs.forEach(function (m) { m.classList.remove('is-marca'); });
    }

    btn.addEventListener('click', function () {
      if (box.classList.contains('is-analizado')) {
        limpiar();
        box.classList.remove('is-analizado');
        btn.textContent = 'Analizar las conversaciones';
        return;
      }
      box.classList.add('is-analizado');
      btn.textContent = 'Volver a empezar';
      msgs.forEach(function (m, i) {
        if (reducido) { m.classList.add('is-marca'); return; }
        timers.push(window.setTimeout(function () { m.classList.add('is-marca'); }, i * 140));
      });
    });
  });

  /* ---------- 3. ¿Conservar la creatividad? ---------- */
  safe(function () {
    var box = one('[data-conserva]');
    if (!box) return;
    var filas = all('li[data-q]', box);
    var res = one('[data-conserva-res]', box);
    var inicial = res.innerHTML;

    function pintar() {
      var resp = filas.map(function (li) {
        var b = one('[aria-pressed="true"]', li);
        return b ? b.getAttribute('data-v') : null;
      });
      var respondidas = resp.filter(Boolean).length;
      if (respondidas < filas.length) {
        res.removeAttribute('data-estado');
        res.innerHTML = respondidas ? 'Respondé las ' + filas.length + ' preguntas para ver la orientación (' + respondidas + ' de ' + filas.length + ').' : inicial;
        return;
      }
      /* Se conserva si las cuatro primeras son "sí" y no hay un problema concreto */
      var conservar = filas.every(function (li, i) { return resp[i] === li.getAttribute('data-q'); });
      if (conservar) {
        res.setAttribute('data-estado', 'conservar');
        res.textContent = 'Conviene conservarla: genera conversaciones con interés real, se entiende y no hay un problema concreto que justifique el cambio.';
      } else {
        var motivos = [];
        if (resp[0] === 'no') motivos.push('no genera conversaciones');
        if (resp[1] === 'no') motivos.push('los contactos no muestran interés real');
        if (resp[2] === 'no') motivos.push('el beneficio no se entiende');
        if (resp[3] === 'no') motivos.push('la promoción ya no está vigente');
        if (resp[4] === 'si') motivos.push('hay un problema concreto identificado');
        res.setAttribute('data-estado', 'revisar');
        res.textContent = 'Hay un motivo para revisarla: ' + motivos.join(', ') + '. Cambiá solo lo que responde a ese motivo y registralo.';
      }
    }

    filas.forEach(function (li) {
      var btns = all('.seg__btn', li);
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          btns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
          pintar();
        });
      });
    });
  });

  /* ---------- 4. Comparador de balance de contactos ---------- */
  safe(function () {
    var box = one('[data-bal]');
    if (!box) return;
    all('[data-bal-col]', box).forEach(function (col) {
      var total = one('[data-bal-total]', col);
      var ok = one('[data-bal-ok]', col);
      var fuera = one('[data-bal-fuera]', col);
      var barOk = one('[data-bal-bar-ok]', col);
      var barFuera = one('[data-bal-bar-fuera]', col);
      var res = one('[data-bal-res]', col);

      function pintar() {
        var t = numero(total);
        var o = numero(ok);
        var f = numero(fuera);
        if (!t) {
          barOk.style.width = barFuera.style.width = '0';
          res.textContent = 'Completá los contactos recibidos.';
          return;
        }
        var pOk = Math.min(100, o / t * 100);
        var pF = Math.min(100 - pOk, f / t * 100);
        barOk.style.width = pOk.toFixed(1) + '%';
        barFuera.style.width = pF.toFixed(1) + '%';
        res.innerHTML = '<strong></strong> potenciales clientes de cada 10 contactos · ' + Math.round(f / t * 100) + ' % fuera de cobertura';
        one('strong', res).textContent = (o / t * 10).toFixed(1).replace('.', ',').replace(',0', '');
        if (o + f > t) {
          var aviso = document.createElement('span');
          aviso.className = 'bal6__aviso';
          aviso.textContent = 'Revisá los números: suman más que los contactos recibidos.';
          res.appendChild(aviso);
        }
      }
      [total, ok, fuera].forEach(function (i) { i.addEventListener('input', pintar); });
      pintar();
    });
  });

  /* ---------- 5. Calculadora de aumento gradual ---------- */
  safe(function () {
    var box = one('[data-calc]');
    if (!box) return;
    var base = one('[data-calc-base]', box);
    var pcts = all('[data-calc-pct]', box);
    var a = one('[data-calc-a]', box);
    var b = one('[data-calc-b]', box);
    var barB = one('[data-calc-barb]', box);
    var res = one('[data-calc-res]', box);
    var dif = one('[data-calc-dif]', box);
    var pct = 10;

    function pintar() {
      var n = numero(base);
      var nuevo = Math.round(n * (1 + pct / 100));
      a.textContent = colones(n);
      b.textContent = colones(nuevo);
      res.textContent = n ? colones(nuevo) : '—';
      dif.textContent = n ? '(+' + colones(nuevo - n) + ' por día, +' + pct + ' %)' : '';
      /* La barra nueva crece en proporción: base al 70 % de alto */
      barB.style.height = (70 * (1 + pct / 100)).toFixed(1) + '%';
    }
    pcts.forEach(function (p) {
      p.addEventListener('click', function () {
        pct = Number(p.getAttribute('data-calc-pct'));
        pcts.forEach(function (o) { o.setAttribute('aria-pressed', o === p ? 'true' : 'false'); });
        pintar();
      });
    });
    base.addEventListener('input', pintar);
    pintar();
  });

  /* ---------- Imprimir solo una parte (la ficha) ---------- */
  safe(function () {
    var limpiar = function () { document.body.removeAttribute('data-imprimir'); };
    window.addEventListener('afterprint', limpiar);
    all('button[data-imprimir]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.body.setAttribute('data-imprimir', btn.getAttribute('data-imprimir'));
        window.print();
        window.setTimeout(limpiar, 1000);
      });
    });
  });

  /* ---------- 7. Ficha de optimización: se guarda, se copia y se borra ---------- */
  safe(function () {
    var box = one('form[data-ficha]');
    if (!box) return;
    var store = guardado('ctvs-clase6-ficha');
    var datos = store.leer();
    var campos = all('[data-ficha]', box);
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
      var lineas = ['FICHA DE OPTIMIZACIÓN · CLASE 6', ''];
      campos.forEach(function (c) {
        lineas.push(c.getAttribute('data-lbl') + ': ' + c.value.trim());
      });
      copiar(lineas.join('\n')).then(function () {
        avisar(msg, 'Ficha copiada. Pegala junto a tu registro mensual de la Clase 4 o donde prefieras.');
      }, function () {
        avisar(msg, 'Tu navegador no dejó copiar. Podés imprimir la ficha o copiar los textos a mano.');
      });
    });

    confirmarDoble(one('[data-ficha-borrar]', box), function () {
      datos = {};
      store.escribir(datos);
      campos.forEach(function (c) { c.value = ''; });
      avisar(msg, 'Ficha en blanco, lista para una nueva decisión.');
    });
  });
})();
