/* CTVS · Clase 8 · Gloz Studio
   Sin librerías. Si este archivo falla, la página se ve completa:
   los estados ocultos dependen de la clase .js-ok, que pone este script.
   Cada módulo corre dentro de safe() para que un error no detenga a los demás. */
(function () {
  'use strict';

  var safe = function (fn) {
    try { fn(); } catch (e) { if (window.console) console.warn('[clase-8]', e); }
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
    var store = guardado('ctvs-clase8-crono');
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

  /* ---------- Pestañas (dudas del Bloque 2) ----------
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

    /* Un enlace directo (por ejemplo #duda-costo) abre su pestaña */
    if (location.hash) all('[data-tabs]').forEach(function (l) { l._elegir(location.hash.slice(1)); });
  });

  /* ---------- 2A. Pasos ante una restricción: casillas y avance ---------- */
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

  /* Campos de texto que se guardan solos en este navegador */
  var recordar = function (campos, attr, store, alCambiar) {
    var datos = store.leer();
    campos.forEach(function (c) {
      var k = c.getAttribute(attr);
      if (typeof datos[k] === 'string') c.value = datos[k];
      c.addEventListener('input', function () {
        datos[k] = c.value;
        store.escribir(datos);
        if (alCambiar) alCambiar();
      });
    });
    return datos;
  };

  /* ---------- 2B. Presupuesto y costo por conversación ---------- */
  safe(function () {
    var box = one('[data-costo8]');
    if (!box) return;
    var gasto = one('[data-costo8-g]', box);
    var conv = one('[data-costo8-c]', box);
    var colones = function (n) { return '₡' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'); };
    function pintar() {
      var g = Number(gasto.value);
      var c = Number(conv.value);
      one('[data-costo8-g-txt]', box).textContent = colones(g);
      one('[data-costo8-c-txt]', box).textContent = c;
      one('[data-costo8-res]', box).textContent = colones(g / c);
      one('[data-costo8-cuenta]', box).textContent = colones(g) + ' ÷ ' + c + (c === 1 ? ' conversación' : ' conversaciones');
    }
    gasto.addEventListener('input', pintar);
    conv.addEventListener('input', pintar);
    pintar();
  });

  /* ---------- 2C. Lista de zonas con y sin cobertura ---------- */
  safe(function () {
    var box = one('[data-zonas]');
    if (!box) return;
    var store = guardado('ctvs-clase8-zonas');
    var leido = store.leer().items;
    var items = Array.isArray(leido) ? leido.filter(function (i) { return i && typeof i.t === 'string' && (i.v === 'si' || i.v === 'no'); }) : [];
    var txt = one('[data-zonas-txt]', box);
    var msg = one('[data-zonas-msg]', box);
    var de = function (v) { return items.filter(function (i) { return i.v === v; }); };

    function pintar() {
      ['si', 'no'].forEach(function (v) {
        var ul = one('[data-zonas-l="' + v + '"]', box);
        ul.textContent = '';
        de(v).forEach(function (item) {
          var li = document.createElement('li');
          var nombre = document.createElement('span');
          var x = document.createElement('button');
          nombre.textContent = item.t;
          x.type = 'button';
          x.textContent = '×';
          x.setAttribute('aria-label', 'Quitar ' + item.t);
          x.addEventListener('click', function () {
            items.splice(items.indexOf(item), 1);
            store.escribir({ items: items });
            pintar();
            txt.focus();
          });
          li.appendChild(nombre);
          li.appendChild(x);
          ul.appendChild(li);
        });
        one('[data-zonas-n="' + v + '"]', box).textContent = de(v).length;
      });
    }
    /* Cada botón agrega la zona a su columna; Enter usa el primero (con cobertura) */
    all('[data-zonas-form] button', box).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var t = txt.value.trim();
        if (!t) { avisar(msg, 'Escribí primero el nombre de la zona.'); txt.focus(); return; }
        /* Una zona no puede estar en las dos listas: la última elección reemplaza a la anterior */
        items = items.filter(function (i) { return i.t.toLowerCase() !== t.toLowerCase(); });
        items.push({ t: t, v: b.value });
        store.escribir({ items: items });
        txt.value = '';
        pintar();
        txt.focus();
      });
    });
    one('[data-zonas-copiar]', box).addEventListener('click', function () {
      if (!items.length) { avisar(msg, 'Agregá al menos una zona para copiar la lista.'); return; }
      var lineas = function (v) { return de(v).map(function (i) { return '- ' + i.t; }).join('\n') || '- (sin zonas)'; };
      copiar('CON COBERTURA\n' + lineas('si') + '\n\nSIN COBERTURA\n' + lineas('no')).then(function () {
        avisar(msg, 'Lista copiada. Tenela a mano al configurar las ubicaciones.');
      }, function () { avisar(msg, 'Tu navegador no dejó copiar la lista.'); });
    });
    pintar();
  });

  /* ---------- 3. Banco de ideas ---------- */
  safe(function () {
    var box = one('[data-ideas]');
    if (!box) return;
    var campos = all('[data-idea]', box);
    var msg = one('[data-ideas-msg]', box);
    function pintar() {
      campos.forEach(function (c) { c.closest('.idea8').classList.toggle('is-on', !!c.value.trim()); });
    }
    var store = guardado('ctvs-clase8-ideas');
    var datos = recordar(campos, 'data-idea', store, pintar);

    one('[data-ideas-copiar]', box).addEventListener('click', function () {
      var llenos = campos.filter(function (c) { return c.value.trim(); });
      if (!llenos.length) { avisar(msg, 'Escribí al menos una idea para copiarla.'); return; }
      copiar('MIS IDEAS PARA PRÓXIMAS CAMPAÑAS\n\n' + llenos.map(function (c) {
        return one('.idea8__tema', c.closest('.idea8')).textContent + ': ' + c.value.trim();
      }).join('\n\n')).then(function () {
        avisar(msg, 'Ideas copiadas.');
      }, function () { avisar(msg, 'Tu navegador no dejó copiar las ideas.'); });
    });
    confirmarDoble(one('[data-ideas-borrar]', box), function () {
      campos.forEach(function (c) { c.value = ''; delete datos[c.getAttribute('data-idea')]; });
      store.escribir(datos);
      pintar();
      avisar(msg, 'Banco de ideas en blanco.');
    });
    pintar();
  });

  /* ---------- 4. Valoración: arma el mensaje y lo abre en WhatsApp ----------
     No hay servidor: nada se envía hasta que la persona toca enviar en WhatsApp. */
  safe(function () {
    var box = one('[data-val]');
    if (!box) return;
    var campos = all('[data-val-c]', box);
    var radios = all('input[type="radio"]', box);
    var enviar = one('[data-val-enviar]', box);
    var msg = one('[data-val-msg]', box);
    var base = enviar.href.split('?')[0];
    var store = guardado('ctvs-clase8-valoracion');
    var datos = recordar(campos, 'data-val-c', store);
    radios.forEach(function (r) {
      r.checked = datos.herramientas === r.value;
      r.addEventListener('change', function () { datos.herramientas = r.value; store.escribir(datos); });
    });

    /* Las preguntas salen del propio formulario, en su orden */
    function mensaje() {
      var partes = [];
      all('.ficha5__campo, fieldset', box).forEach(function (p) {
        var c = one('textarea', p);
        var elegido = one('input:checked', p);
        var r = c ? c.value.trim() : (elegido ? elegido.value : '');
        if (r) partes.push('*' + one('span, legend', p).textContent.trim() + '*\n' + r);
      });
      return partes.length ? 'Mi valoración de la capacitación CTVS\n\n' + partes.join('\n\n') : '';
    }
    enviar.addEventListener('click', function (e) {
      var m = mensaje();
      if (!m) { e.preventDefault(); avisar(msg, 'Respondé al menos una pregunta antes de enviar.'); return; }
      enviar.href = base + '?text=' + encodeURIComponent(m);
    });
    one('[data-val-copiar]', box).addEventListener('click', function () {
      var m = mensaje();
      if (!m) { avisar(msg, 'Respondé al menos una pregunta antes de copiar.'); return; }
      copiar(m).then(function () { avisar(msg, 'Respuestas copiadas.'); }, function () { avisar(msg, 'Tu navegador no dejó copiar las respuestas.'); });
    });
  });

  /* ---------- 2. Pizarra de consultas del grupo ---------- */
  safe(function () {
    var box = one('[data-piz]');
    if (!box) return;
    var store = guardado('ctvs-clase8-consultas');
    var leido = store.leer().items;
    var items = Array.isArray(leido) ? leido.filter(function (i) { return i && typeof i.t === 'string'; }) : [];
    var form = one('[data-piz-form]', box);
    var txt = one('[data-piz-txt]', box);
    var lista = one('[data-piz-lista]', box);
    var cuenta = one('[data-piz-cuenta]', box);

    function contar() {
      var listas = items.filter(function (i) { return i.ok; }).length;
      cuenta.textContent = items.length ? listas + ' de ' + items.length + ' respondidas' : 'Todavía no hay consultas anotadas.';
    }
    function guardar() { store.escribir({ items: items }); contar(); }

    function pintar() {
      lista.textContent = '';
      items.forEach(function (item) {
        var li = document.createElement('li');
        var label = document.createElement('label');
        var check = document.createElement('input');
        var span = document.createElement('span');
        var quitar = document.createElement('button');
        check.type = 'checkbox';
        check.checked = !!item.ok;
        span.textContent = item.t;
        quitar.type = 'button';
        quitar.className = 'piz7__x';
        quitar.textContent = '×';
        quitar.setAttribute('aria-label', 'Quitar la consulta: ' + item.t);
        check.addEventListener('change', function () { item.ok = check.checked; guardar(); });
        quitar.addEventListener('click', function () {
          items.splice(items.indexOf(item), 1);
          guardar();
          pintar();
          txt.focus();
        });
        label.appendChild(check);
        label.appendChild(span);
        li.appendChild(label);
        li.appendChild(quitar);
        lista.appendChild(li);
      });
      contar();
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var t = txt.value.trim();
      if (!t) { txt.focus(); return; }
      items.push({ t: t, ok: false });
      txt.value = '';
      guardar();
      pintar();
    });
    pintar();
  });
})();
