/* CTVS · Clase 2 · Gloz Studio
   Sin librerías. Si este archivo falla, la página se ve completa:
   los estados ocultos dependen de la clase .js-ok, que pone este script.
   Cada módulo corre dentro de safe() para que un error no detenga a los demás. */
(function () {
  'use strict';

  var safe = function (fn) {
    try { fn(); } catch (e) { if (window.console) console.warn('[clase-2]', e); }
  };
  var all = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var one = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.documentElement.classList.add('js-ok');

  /* Números con punto de miles, como en el material (₡17.500) */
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
      if (hecho) ok(); else mal();
    });
  };

  /* Mensaje breve junto a un botón */
  var avisar = function (el, texto) {
    if (!el) return;
    el.textContent = texto;
    window.clearTimeout(el._t);
    el._t = window.setTimeout(function () { el.textContent = ''; }, 5000);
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

  /* Control segmentado genérico: marca el botón elegido y avisa el valor */
  var segmentado = function (btns, attr, alElegir) {
    function elegir(valor) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute(attr) === valor ? 'true' : 'false'); });
      alElegir(valor);
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { elegir(b.getAttribute(attr)); });
    });
    return elegir;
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
    var store = guardado('ctvs-clase2-crono');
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

  /* ---------- Pestañas genéricas (comparación de ofertas y Ads Manager) ---------- */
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
          if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
          if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
          if (e.key === 'Home') n = 0;
          if (e.key === 'End') n = tabs.length - 1;
          if (n !== null) { e.preventDefault(); elegir(n, true); }
        });
      });
      elegir(0, false);
    });
  });

  /* ---------- 1. Seis preguntas: qué pensar o ejemplo de Liberty ---------- */
  safe(function () {
    var box = one('[data-preg6]');
    if (!box) return;
    segmentado(all('[data-preg-modo]', box), 'data-preg-modo', function (modo) {
      box.setAttribute('data-modo', modo);
    })('pensar');
    alAparecer(box, function () { box.classList.add('is-in'); });
  });

  /* ---------- Campos compartidos: zona, servicio, oferta, pieza y texto ----------
     Un mismo dato puede aparecer en varias secciones (data-campo="zona").
     Al escribir en uno se actualizan los demás y se guarda en este navegador. */
  var campos = (function () {
    var store = guardado('ctvs-clase2-campos');
    var datos = store.leer();
    var oyentes = [];

    function valor(clave) { return typeof datos[clave] === 'string' ? datos[clave] : ''; }

    function pintar(clave, origen) {
      all('[data-campo="' + clave + '"]').forEach(function (el) {
        if (el !== origen && el.value !== valor(clave)) el.value = valor(clave);
      });
      all('[data-eco-campo="' + clave + '"]').forEach(function (el) { el.textContent = valor(clave).trim(); });
      oyentes.forEach(function (fn) { fn(clave); });
    }

    function poner(clave, v, origen) {
      datos[clave] = v;
      store.escribir(datos);
      pintar(clave, origen);
    }

    safe(function () {
      var claves = {};
      all('[data-campo]').forEach(function (el) {
        var clave = el.getAttribute('data-campo');
        claves[clave] = true;
        /* Los textos con ejemplo arrancan con el ejemplo si la persona todavía no escribió nada */
        if (!(clave in datos) && el.hasAttribute('data-ejemplo')) datos[clave] = el.getAttribute('data-ejemplo');
        el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { poner(clave, el.value, el); });
      });
      Object.keys(claves).forEach(function (c) { pintar(c, null); });
    });

    return {
      valor: valor,
      poner: poner,
      alCambiar: function (fn) { oyentes.push(fn); }
    };
  })();

  /* Textos que se copian con los botones data-copiar-de */
  var servicioCorto = function (s) {
    var mapa = { 'Internet para el hogar': 'Internet hogar', 'Un paquete': 'Paquete' };
    return mapa[s] || s;
  };
  var hoyTxt = function (iso) {
    var p = (iso || '').split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : '';
  };
  var textos = {
    idea: function () {
      var hueco = '__________';
      return 'Quiero que personas de ' + (campos.valor('zona').trim() || hueco) +
        ' consulten por ' + (campos.valor('servicio').trim() || hueco).toLowerCase() +
        ' porque les quiero comunicar ' + (campos.valor('oferta').trim() || hueco) +
        '. La acción que espero es que me escriban por WhatsApp.';
    },
    textopub: function () {
      return ['gancho', 'beneficio', 'cta'].map(function (c) { return campos.valor(c).trim(); })
        .filter(Boolean).join('\n');
    },
    nombre: function () {
      var fecha = one('[data-nombre-fecha]');
      return [
        'Liberty',
        servicioCorto(campos.valor('servicio').trim()) || '[servicio]',
        campos.valor('zona').trim() || '[zona]',
        'WhatsApp',
        (fecha && hoyTxt(fecha.value)) || '[fecha]'
      ].join(' | ');
    }
  };

  safe(function () {
    all('[data-copiar-de]').forEach(function (btn) {
      var tipo = btn.getAttribute('data-copiar-de');
      var msg = one('[data-msg]', btn.parentNode);
      btn.addEventListener('click', function () {
        var texto = textos[tipo] ? textos[tipo]() : '';
        if (!texto) { avisar(msg, 'Todavía no hay texto para copiar.'); return; }
        copiar(texto).then(function () {
          avisar(msg, 'Copiado. Pegalo donde lo necesites.');
        }, function () {
          window.prompt('Copiá este texto:', texto);
        });
      });
    });
  });

  /* ---------- 3. Anatomía del anuncio y ejemplo de gancho ---------- */
  safe(function () {
    var box = one('[data-anatomia]');
    if (!box) return;
    var btns = all('[data-ana]', box);
    var partes = all('[data-ana-parte]', box);
    var activo = '';

    function elegir(clave) {
      activo = activo === clave ? '' : clave;
      box.classList.toggle('is-foco', !!activo);
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ana') === activo ? 'true' : 'false'); });
      partes.forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-ana-parte') === activo); });
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { elegir(b.getAttribute('data-ana')); });
    });
  });

  safe(function () {
    var box = one('[data-gancho]');
    var txt = one('[data-gancho-txt]');
    if (!box || !txt) return;
    var frases = {
      aviso: 'Planes de internet disponibles',
      gancho: '¿Estás buscando una mejor opción de internet para tu hogar?'
    };
    segmentado(all('[data-gancho-modo]', box), 'data-gancho-modo', function (modo) {
      box.setAttribute('data-modo', modo);
      txt.textContent = frases[modo];
    })('gancho');
  });

  /* ---------- 4. Galería: visor de imágenes ---------- */
  safe(function () {
    var visor = one('[data-visor]');
    if (!visor || typeof visor.showModal !== 'function') return;
    var img = one('[data-visor-img]', visor);
    var tit = one('[data-visor-tit]', visor);
    var cuenta = one('[data-visor-cuenta]', visor);
    var prev = one('[data-visor-prev]', visor);
    var next = one('[data-visor-next]', visor);
    var grupo = [];
    var idx = 0;
    var origen = null;

    function mostrar(i) {
      idx = (i + grupo.length) % grupo.length;
      var a = grupo[idx];
      var miniatura = one('img', a);
      img.src = a.getAttribute('href');
      img.alt = miniatura ? miniatura.alt : '';
      tit.textContent = a.getAttribute('data-titulo') || '';
      cuenta.textContent = (idx + 1) + ' de ' + grupo.length;
      prev.hidden = next.hidden = grupo.length < 2;
    }

    all('a[data-zoom]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var cont = a.closest('.carpeta__fotos, .misma__panel') || document;
        grupo = all('a[data-zoom]', cont);
        origen = a;
        mostrar(grupo.indexOf(a));
        visor.showModal();
      });
    });

    prev.addEventListener('click', function () { mostrar(idx - 1); });
    next.addEventListener('click', function () { mostrar(idx + 1); });
    one('[data-visor-cerrar]', visor).addEventListener('click', function () { visor.close(); });
    visor.addEventListener('click', function (e) { if (e.target === visor) visor.close(); });
    visor.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') mostrar(idx - 1);
      if (e.key === 'ArrowRight') mostrar(idx + 1);
    });
    visor.addEventListener('close', function () {
      img.removeAttribute('src');
      if (origen) origen.focus();
    });
  });

  safe(function () {
    var gal = one('[data-galeria]');
    if (gal) alAparecer(gal, function () { gal.classList.add('is-in'); });
  });

  /* ---------- 5. Volver al texto de ejemplo ---------- */
  safe(function () {
    var box = one('[data-textopub]');
    if (!box) return;
    var btn = one('[data-restaurar]', box);
    var msg = one('[data-msg]', btn.parentNode);
    btn.addEventListener('click', function () {
      all('[data-ejemplo]', box).forEach(function (el) {
        campos.poner(el.getAttribute('data-campo'), el.getAttribute('data-ejemplo'), null);
      });
      avisar(msg, 'Volviste al texto de ejemplo.');
    });
  });

  /* ---------- 6. Calculadora: costo por conversación ---------- */
  safe(function () {
    var box = one('[data-costo]');
    if (!box) return;
    var gasto = one('[data-costo-gasto]', box);
    var conv = one('[data-costo-conv]', box);
    var res = one('[data-costo-res]', box);
    function pintar() {
      var g = Number(gasto.value);
      var c = Number(conv.value);
      res.textContent = g >= 0 && c > 0 ? '₡' + miles(g / c) : '—';
    }
    gasto.addEventListener('input', pintar);
    conv.addEventListener('input', pintar);
    pintar();
  });

  /* ---------- 7. Tres niveles: campaña, conjunto y anuncio ---------- */
  safe(function () {
    var box = one('[data-niveles]');
    if (!box) return;
    var niveles = all('[data-nivel]', box);
    var cajas = all('[data-nivel-caja]', box);
    var activo = -1;

    function elegir(i) {
      activo = activo === i ? -1 : i;
      box.classList.toggle('is-foco', activo >= 0);
      niveles.forEach(function (li, k) {
        li.classList.toggle('is-on', k === activo);
        one('.nivel__btn', li).setAttribute('aria-pressed', k === activo ? 'true' : 'false');
      });
      cajas.forEach(function (c) { c.classList.toggle('is-on', Number(c.getAttribute('data-nivel-caja')) === activo); });
    }

    niveles.forEach(function (li, i) {
      one('.nivel__btn', li).addEventListener('click', function () { elegir(i); });
    });
    one('.cajas', box).addEventListener('click', function (e) {
      var c = e.target.closest('[data-nivel-caja]');
      if (c) elegir(Number(c.getAttribute('data-nivel-caja')));
    });
  });

  /* ---------- 8. Presupuesto diario: referencia de 7 días y tope diario ---------- */
  safe(function () {
    var box = one('[data-presu]');
    if (!box) return;
    function texto(clave, v) {
      all('[data-presu-txt="' + clave + '"]', box).forEach(function (el) { el.textContent = v; });
    }
    var primera = true;
    segmentado(all('[data-presu-dia]', box), 'data-presu-dia', function (v) {
      var d = Number(v);
      texto('dia', '₡' + miles(d));
      texto('semana', '₡' + miles(d * 7));
      texto('tope', '₡' + miles(d * 1.75));
      if (!primera && !reduce) {
        box.classList.remove('is-cambio');
        void box.offsetWidth;
        box.classList.add('is-cambio');
      }
      primera = false;
    })('2500');
    alAparecer(box, function () { box.classList.add('is-in'); });
  });

  /* ---------- 8. Aprendizaje: 50 eventos ---------- */
  safe(function () {
    var cont = one('[data-aprende]');
    if (!cont) return;
    var html = '';
    for (var i = 0; i < 50; i++) html += '<i></i>';
    cont.innerHTML = html;
    var puntos = all('i', cont);
    alAparecer(cont, function () {
      if (reduce) { puntos.forEach(function (p) { p.classList.add('is-on'); }); return; }
      puntos.forEach(function (p, k) {
        window.setTimeout(function () { p.classList.add('is-on'); }, k * 28);
      });
    });
  });

  /* ---------- 9. Nombre de campaña ---------- */
  safe(function () {
    var box = one('[data-nombre]');
    if (!box) return;
    var fecha = one('[data-nombre-fecha]', box);
    var res = one('[data-nombre-res]', box);
    var d = new Date();
    fecha.value = d.getFullYear() + '-' + dosDig(d.getMonth() + 1) + '-' + dosDig(d.getDate());
    function pintar() { res.textContent = textos.nombre(); }
    fecha.addEventListener('input', pintar);
    campos.alCambiar(function (clave) { if (clave === 'servicio' || clave === 'zona') pintar(); });
    pintar();
  });

  /* ---------- Pasos marcados, demostración, revisión final y checklist ---------- */
  safe(function () {
    var store = guardado('ctvs-clase2-respuestas');
    var datos = store.leer();
    var inputs = all('[data-guardar]');

    var form = one('[data-check]');
    var items = form ? all('.check__item', form) : [];
    var aro = one('[data-avance]');
    var listosEl = one('[data-avance-listos]');
    var pendEl = one('[data-avance-pend]');
    var msg = one('[data-check-msg]');
    var copia = one('[data-check-copia]');

    /* Avance de cada paso de la demostración */
    var navLinks = all('[data-demo-ir]');
    function demo() {
      navLinks.forEach(function (a) {
        var grupo = a.getAttribute('data-demo-ir');
        var cajas = all('[data-grupo="' + grupo + '"] input[type="checkbox"]');
        var hechos = cajas.filter(function (c) { return c.checked; }).length;
        var cuenta = one('[data-demo-cuenta]', a);
        if (cuenta) cuenta.textContent = hechos + ' de ' + cajas.length;
        a.classList.toggle('is-completo', cajas.length > 0 && hechos === cajas.length);
      });
    }

    /* Revisión final: publicar solo si todo está confirmado */
    var decision = one('[data-decision]');
    var faltanEl = one('[data-decision-faltan]');
    function revision() {
      if (!decision) return;
      var cajas = all('[data-grupo="revision"] input[type="checkbox"]');
      var faltan = cajas.filter(function (c) { return !c.checked; }).length;
      decision.classList.toggle('is-listo', faltan === 0);
      faltanEl.textContent = faltan === cajas.length
        ? 'Todavía no confirmaste ningún punto. Si existe una duda sobre cualquiera, guardá la campaña como borrador y solicitá una revisión.'
        : 'Te ' + (faltan === 1 ? 'falta confirmar 1 punto' : 'faltan confirmar ' + faltan + ' puntos') + '. Si existe una duda, guardá la campaña como borrador y solicitá una revisión.';
    }

    function avance() {
      demo();
      revision();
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
      var texto = 'Clase 2 CTVS: mis pendientes antes de publicar\n' + pendientes.join('\n');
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

  /* ---------- 9. Paso actual en la barra de la demostración ---------- */
  safe(function () {
    var links = all('[data-demo-ir]');
    if (!links.length) return;
    var pasos = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var ticking = false;
    function actualizar() {
      ticking = false;
      var linea = window.innerHeight * 0.4;
      var idx = -1;
      pasos.forEach(function (p, i) { if (p && p.getBoundingClientRect().top <= linea) idx = i; });
      links.forEach(function (a, i) {
        var si = i === idx;
        a.classList.toggle('is-actual', si);
        if (si) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(actualizar); }
    }, { passive: true });
    actualizar();
  });
})();
