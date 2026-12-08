/* CTVS · Clase 1 · Gloz Studio
   Sin librerías. Si este archivo falla, la página se ve completa:
   todo estado oculto depende de la clase .js y de este script.
   Cada módulo corre dentro de safe() para que un error no detenga a los demás. */
(function () {
  'use strict';

  var safe = function (fn) {
    try { fn(); } catch (e) { if (window.console) console.warn('[clase-1]', e); }
  };
  var all = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var one = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Números con punto de miles, como en el material (₡23.100) */
  var miles = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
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

  /* Contador que sube hasta el número (se salta con "reducir movimiento") */
  var contar = function (el) {
    var meta = Number(el.getAttribute('data-contar'));
    if (reduce || !meta) { el.textContent = meta; return; }
    var t0 = null;
    var dur = 700;
    var paso = function (t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(meta * (1 - Math.pow(1 - k, 3)));
      if (k < 1) window.requestAnimationFrame(paso);
    };
    window.requestAnimationFrame(paso);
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

  /* ---------- Aparición de bloques marcados con data-reveal ---------- */
  safe(function () {
    var els = all('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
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

    var TOTAL = 90 * 60 * 1000;
    var store = guardado('ctvs-clase1-crono');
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
      } else if (terminado) {
        ahora.innerHTML = '<strong>Tiempo de la clase cumplido.</strong>';
      } else {
        var b = bloques[idx];
        ahora.innerHTML = (estado.corriendo ? 'Ahora: ' : 'En pausa: ') + '<strong></strong> · quedan ' + mmss(b.hasta - ms) + ' de este bloque';
        one('strong', ahora).textContent = (idx + 1) + '. ' + b.nombre;
      }

      play.textContent = estado.corriendo ? 'Pausar' : (empezado ? 'Continuar' : 'Iniciar');

      chip.hidden = !empezado;
      chip.classList.toggle('is-pausa', !estado.corriendo);
      chipTxt.textContent = mmss(ms) + (terminado ? ' · fin' : ' · bloque ' + (idx + 1) + '/12');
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

  /* ---------- 1. Alcance: publicación frente a publicidad paga ---------- */
  safe(function () {
    var fig = one('[data-alcance]');
    if (!fig) return;
    var btns = all('[data-alcance-modo]', fig);
    var textos = all('[data-alcance-txt]', fig);
    function elegir(modo) {
      fig.classList.toggle('is-organico', modo === 'organico');
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-alcance-modo') === modo ? 'true' : 'false'); });
      textos.forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-alcance-txt') === modo); });
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { elegir(b.getAttribute('data-alcance-modo')); });
    });
    elegir('pago');
  });

  /* ---------- 1. Etapas: recorrerlas una por una ---------- */
  safe(function () {
    var box = one('[data-etapas]');
    if (!box) return;
    var items = all('.etapas__lista li', box);
    var prev = one('[data-etapas-prev]', box);
    var next = one('[data-etapas-next]', box);
    var cuenta = one('[data-etapas-cuenta]', box);
    var idx = -1;

    function pintar() {
      box.classList.toggle('is-paso', idx >= 0);
      items.forEach(function (li, i) {
        li.classList.toggle('is-on', i === idx);
        li.classList.toggle('is-pasado', idx >= 0 && i < idx);
      });
      cuenta.textContent = idx < 0 ? 'Todas' : 'Etapa ' + (idx + 1) + ' de ' + items.length;
      next.textContent = idx < 0 ? 'Recorrer etapas ›' : (idx === items.length - 1 ? 'Ver todas' : 'Siguiente ›');
    }

    next.addEventListener('click', function () {
      idx = idx >= items.length - 1 ? -1 : idx + 1;
      pintar();
    });
    prev.addEventListener('click', function () {
      idx = idx <= -1 ? items.length - 1 : idx - 1;
      pintar();
    });
    items.forEach(function (li, i) {
      li.addEventListener('click', function () { idx = i; pintar(); });
    });
    pintar();
  });

  /* ---------- 2. Ejemplo: pestañas de escenarios ---------- */
  safe(function () {
    var box = one('[data-ejemplo]');
    if (!box) return;
    var tabs = all('[role="tab"]', box);
    var paneles = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var compara = one('[data-compara]', box);
    var filas = all('[data-col]', compara);

    function elegir(i, foco) {
      tabs.forEach(function (t, k) {
        var si = k === i;
        t.setAttribute('aria-selected', si ? 'true' : 'false');
        t.tabIndex = si ? 0 : -1;
        paneles[k].hidden = !si;
      });
      if (foco) tabs[i].focus();
      all('[data-contar]', paneles[i]).forEach(contar);
      compara.classList.add('is-foco');
      filas.forEach(function (p) { p.classList.toggle('is-on', Number(p.getAttribute('data-col')) === i); });
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { elegir(i, false); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') n = 0;
        if (e.key === 'End') n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); elegir(n, true); }
      });
    });

    /* Estado inicial sin animar el contador: los números ya están escritos en el HTML */
    tabs.forEach(function (t, k) {
      t.setAttribute('aria-selected', k === 0 ? 'true' : 'false');
      t.tabIndex = k === 0 ? 0 : -1;
      paneles[k].hidden = k !== 0;
    });
    compara.classList.add('is-foco');
    filas.forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-col') === '0'); });
  });

  /* ---------- 3. Simulador de inversión: 7 o 14 días ---------- */
  safe(function () {
    var box = one('[data-simu]');
    if (!box) return;
    var DIARIO = 3300;
    var btns = all('[data-simu-dias]', box);
    var slider = one('[data-simu-slider]', box);
    var cal = one('[data-simu-cal]', box);
    var dias = 7;

    function texto(clave, valor) {
      all('[data-simu-txt="' + clave + '"]', box).forEach(function (el) { el.textContent = valor; });
    }

    function calendario() {
      var html = '';
      for (var d = 0; d < dias; d++) {
        html += '<div class="dia" style="--i:' + d + '"><span>Día ' + (d + 1) + '</span>' +
          '<svg aria-hidden="true" focusable="false"><use href="#i-chat"/></svg><b data-simu-dia></b></div>';
      }
      cal.innerHTML = html;
    }

    function pintar() {
      var porDia = Number(slider.value);
      texto('dias', dias);
      texto('inversion', '₡' + miles(DIARIO * dias));
      texto('rango', (10 * dias) + '–' + (15 * dias));
      texto('pordia', porDia);
      texto('total', porDia * dias);
      texto('costo', '₡' + miles(DIARIO / porDia));
      all('[data-simu-dia]', cal).forEach(function (b) { b.textContent = porDia; });
    }

    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        dias = Number(b.getAttribute('data-simu-dias'));
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        calendario();
        pintar();
      });
    });
    slider.addEventListener('input', pintar);

    calendario();
    pintar();
  });

  /* ---------- 4. Calculadora: 90 conversaciones y su cierre hipotético ---------- */
  safe(function () {
    var box = one('[data-calc]');
    if (!box) return;
    var CONV = 90;
    var btns = all('[data-calc-pct]', box);
    var cont = one('[data-calc-puntos]', box);
    var numEl = one('[data-calc-txt="ventas"]', box);
    var opEl = one('[data-calc-txt="op"]', box);
    var html = '';
    for (var i = 0; i < CONV; i++) html += '<span class="punto"></span>';
    cont.innerHTML = html;
    var puntos = all('.punto', cont);

    function elegir(pct) {
      var ventas = CONV * pct / 100;
      var enteras = Math.floor(ventas);
      var fraccion = ventas - enteras > 0;
      numEl.textContent = fraccion ? enteras + '–' + (enteras + 1) : String(ventas);
      opEl.textContent = CONV + ' × ' + pct + '% = ' + String(ventas).replace('.', ',');
      puntos.forEach(function (p, k) {
        p.style.setProperty('--d', (k * 22) + 'ms');
        p.classList.toggle('is-venta', k < enteras);
        p.classList.toggle('is-media', fraccion && k === enteras);
      });
      btns.forEach(function (b) { b.setAttribute('aria-pressed', Number(b.getAttribute('data-calc-pct')) === pct ? 'true' : 'false'); });
    }

    btns.forEach(function (b) {
      b.addEventListener('click', function () { elegir(Number(b.getAttribute('data-calc-pct'))); });
    });
    elegir(5);
  });

  /* ---------- 6. Juego: adivinar la herramienta por su analogía ---------- */
  safe(function () {
    var btn = one('[data-juego]');
    var eco = one('[data-eco]');
    if (!btn || !eco) return;
    var ayuda = one('[data-juego-ayuda]');
    var cartas = all('[data-tool]', eco);

    function revelar(carta) {
      var li = carta.parentNode;
      var si = !li.classList.contains('is-revelada');
      li.classList.toggle('is-revelada', si);
      carta.setAttribute('aria-expanded', si ? 'true' : 'false');
    }

    function juego(on) {
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? 'Mostrar todas las respuestas' : 'Jugar: ¿qué herramienta es?';
      eco.classList.toggle('is-juego', on);
      ayuda.hidden = !on;
      cartas.forEach(function (c) {
        c.parentNode.classList.remove('is-revelada');
        if (on) {
          c.setAttribute('role', 'button');
          c.setAttribute('tabindex', '0');
          c.setAttribute('aria-expanded', 'false');
        } else {
          c.removeAttribute('role');
          c.removeAttribute('tabindex');
          c.removeAttribute('aria-expanded');
        }
      });
    }

    cartas.forEach(function (c) {
      c.addEventListener('click', function () { if (eco.classList.contains('is-juego')) revelar(c); });
      c.addEventListener('keydown', function (e) {
        if (!eco.classList.contains('is-juego')) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); revelar(c); }
      });
    });
    btn.addEventListener('click', function () { juego(btn.getAttribute('aria-pressed') !== 'true'); });
  });

  /* ---------- Pasos marcados y checklist: se guardan en este navegador ---------- */
  safe(function () {
    var store = guardado('ctvs-clase1-respuestas');
    var datos = store.leer();
    var inputs = all('[data-guardar]');

    var form = one('[data-check]');
    var items = form ? all('.check__item', form) : [];
    var aro = one('[data-avance]');
    var listosEl = one('[data-avance-listos]');
    var pendEl = one('[data-avance-pend]');
    var msg = one('[data-check-msg]');
    var copia = one('[data-check-copia]');

    function avance() {
      if (!form) return;
      var listos = 0;
      var pend = 0;
      items.forEach(function (fs) {
        var marcado = one('input:checked', fs);
        var v = marcado ? marcado.value : '';
        if (v === 'listo') listos++;
        if (v === 'pendiente') pend++;
        fs.classList.toggle('is-listo', v === 'listo');
      });
      aro.style.setProperty('--p', (listos / items.length).toFixed(3));
      listosEl.textContent = listos;
      pendEl.textContent = pend === 1 ? '1 pendiente' : pend + ' pendientes';
    }

    inputs.forEach(function (inp) {
      var clave = inp.getAttribute('data-guardar');
      if (inp.type === 'checkbox') inp.checked = datos[clave] === true;
      if (inp.type === 'radio') inp.checked = datos[clave] === inp.value;
      inp.addEventListener('change', function () {
        datos[clave] = inp.type === 'checkbox' ? inp.checked : inp.value;
        store.escribir(datos);
        avance();
      });
    });
    avance();

    if (!form) return;

    function aviso(texto) {
      msg.textContent = texto;
      window.clearTimeout(aviso.t);
      aviso.t = window.setTimeout(function () { msg.textContent = ''; }, 6000);
    }

    function copiar(texto) {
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
        if (hecho) ok(); else mal();
      });
    }

    one('[data-copiar]', form).addEventListener('click', function () {
      var pendientes = items.filter(function (fs) {
        var m = one('input:checked', fs);
        return m && m.value === 'pendiente';
      }).map(function (fs) { return '- ' + one('legend', fs).textContent.trim(); });

      copia.hidden = true;
      if (!pendientes.length) {
        aviso('No tenés nada marcado como pendiente.');
        return;
      }
      var texto = 'Clase 1 CTVS: mis pendientes antes de la clase 2\n' + pendientes.join('\n');
      copiar(texto).then(function () {
        aviso('Copiado: ' + pendientes.length + (pendientes.length === 1 ? ' pendiente.' : ' pendientes.') + ' Pegalo donde lo necesites.');
      }, function () {
        /* Sin permiso de portapapeles: se muestra el texto seleccionado para copiarlo a mano */
        copia.value = texto;
        copia.hidden = false;
        copia.focus();
        copia.select();
        aviso('Tu navegador no dejó copiar solo. Copiá el texto de abajo (ya está seleccionado).');
      });
    });

    confirmarDoble(one('[data-borrar]', form), function () {
      all('input[type="radio"]', form).forEach(function (r) {
        r.checked = false;
        delete datos[r.getAttribute('data-guardar')];
      });
      store.escribir(datos);
      copia.hidden = true;
      avance();
      aviso('Respuestas borradas.');
    });
  });
})();
