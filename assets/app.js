/* ============================================================
   Resultados C.R.I. — lógica de filtros y render
   Sin dependencias. Compatible con apertura directa (file://)
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.CRI_DATA;
  if (!DATA || !DATA.results) return;

  var RESULTS = DATA.results;
  var MAX_VEL = RESULTS.reduce(function (m, r) { return Math.max(m, r.vel); }, 0);

  var els = {
    q: document.getElementById('q'),
    qClear: document.getElementById('q-clear'),
    city: document.getElementById('city'),
    sort: document.getElementById('sort'),
    reset: document.getElementById('reset'),
    emptyReset: document.getElementById('empty-reset'),
    groups: document.getElementById('groups'),
    empty: document.getElementById('empty'),
    podium: document.getElementById('podium'),
    podiumBlock: document.getElementById('podium-block'),
    count: document.getElementById('count'),
    ovBest: document.getElementById('ov-best'),
    ovBestName: document.getElementById('ov-best-name'),
    ovAvg: document.getElementById('ov-avg'),
    ovSpread: document.getElementById('ov-spread'),
    ovCities: document.getElementById('ov-cities')
  };

  var state = { q: '', gender: 'all', city: 'all', sort: 'pos' };

  /* ---------- utilidades ---------- */
  function normaliza(s) {
    return (s || '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  /* m:ss,mmm — formato de la planilla oficial */
  function clock(ms) {
    var m = Math.floor(ms / 60000);
    var s = Math.floor((ms % 60000) / 1000);
    var milli = ms % 1000;
    return m + ':' + pad2(s) + ',' + ('00' + milli).slice(-3);
  }

  /* m:ss — para promedios */
  function clockShort(ms) {
    var m = Math.floor(ms / 60000);
    var s = Math.floor((ms % 60000) / 1000);
    return m + ':' + pad2(s);
  }

  function vel(n) { return n.toFixed(2).replace('.', ','); }

  function velWidth(v) {
    return Math.max(6, Math.min(100, Math.round((v / MAX_VEL) * 100))) + '%';
  }

  /* ---------- filtros ---------- */
  function coincide(r) {
    if (state.gender !== 'all' && r.gender !== state.gender) return false;
    if (state.city === '__none__') {
      if (r.city) return false;
    } else if (state.city !== 'all' && r.city !== state.city) {
      return false;
    }
    if (state.q) {
      var hay = normaliza(r.name + ' ' + r.dorsal + ' ' + r.city + ' ' + r.gender);
      if (hay.indexOf(state.q) === -1) return false;
    }
    return true;
  }

  function ordenar(lista) {
    var copia = lista.slice();
    switch (state.sort) {
      case 'time':
        copia.sort(function (a, b) { return a.ms - b.ms; });
        break;
      case 'name':
        copia.sort(function (a, b) {
          return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
        });
        break;
      case 'dorsal':
        copia.sort(function (a, b) { return a.dorsal - b.dorsal; });
        break;
      case 'vel':
        copia.sort(function (a, b) { return b.vel - a.vel || a.ms - b.ms; });
        break;
      default:
        copia.sort(function (a, b) { return a.pos - b.pos; });
    }
    return copia;
  }

  /* ---------- contadores ---------- */
  function pintarResumen(lista) {
    var total = lista.length;
    var f = lista.filter(function (r) { return r.gender === 'F'; }).length;
    var m = total - f;

    var html = '<b>' + total + '</b> ' + (total === 1 ? 'atleta' : 'atletas');
    if (state.gender === 'all' && total > 0) {
      html += ' <span aria-hidden="true">·</span> <b>' + f + '</b> F <span aria-hidden="true">·</span> <b>' + m + '</b> M';
    }
    els.count.innerHTML = html;

    if (!total) {
      els.ovBest.textContent = '—';
      els.ovBestName.textContent = '';
      els.ovAvg.textContent = '—';
      els.ovSpread.textContent = '—';
      els.ovCities.textContent = '—';
      return;
    }

    var porTiempo = lista.slice().sort(function (a, b) { return a.ms - b.ms; });
    var mejor = porTiempo[0];
    var ultimo = porTiempo[porTiempo.length - 1];
    var suma = lista.reduce(function (acc, r) { return acc + r.ms; }, 0);
    var ciudades = {};
    lista.forEach(function (r) { if (r.city) ciudades[r.city] = true; });

    els.ovBest.textContent = mejor.timeShort;
    els.ovBestName.textContent = mejor.name;
    els.ovAvg.textContent = clockShort(suma / total);
    els.ovSpread.textContent = clock(ultimo.ms - mejor.ms);
    els.ovCities.textContent = String(Object.keys(ciudades).length);
  }

  /* ---------- podio ---------- */
  function pintarPodio(lista) {
    var top = lista.slice().sort(function (a, b) { return a.ms - b.ms; }).slice(0, 3);
    if (!top.length) {
      els.podiumBlock.hidden = true;
      els.podium.innerHTML = '';
      return;
    }
    els.podiumBlock.hidden = false;

    var medallas = ['1.º', '2.º', '3.º'];
    els.podium.innerHTML = top.map(function (r, i) {
      var esMujer = r.gender === 'F';
      var lugar = r.pos === 1
        ? (esMujer ? 'Ganadora' : 'Ganador')
        : 'Pos. ' + r.pos;
      return '' +
        '<li class="podium__item podium__item--' + (i + 1) + ' reveal" style="--i:' + i + '">' +
          '<span class="podium__rank">' + medallas[i] + '</span>' +
          '<p class="podium__name">' + escapeHtml(r.name) + '</p>' +
          '<span class="podium__time">' + r.timeShort + '</span>' +
          '<span class="podium__meta">' +
            (esMujer ? 'Femenino' : 'Masculino') + ' · ' + lugar +
            ' · Dorsal #' + r.dorsal + (r.city ? ' · ' + escapeHtml(r.city) : '') +
          '</span>' +
        '</li>';
    }).join('');
  }

  /* ---------- tabla ---------- */
  function filaTabla(r, i) {
    var podium = r.pos <= 3 ? ' rank--' + r.pos : '';
    var dif = r.diff
      ? '<span>' + r.diff + '</span>'
      : '<span class="tag-lead">Líder</span>';
    var ciudad = r.city
      ? '<td class="city">' + escapeHtml(r.city) + '</td>'
      : '<td class="city is-empty">Sin dato</td>';

    return '' +
      '<tr class="reveal" style="--i:' + (i % 12) + '">' +
        '<td class="pos"><span class="rank' + podium + '">' + r.pos + '</span></td>' +
        '<td class="dorsal">#' + r.dorsal + '</td>' +
        '<td class="name"><span class="athlete">' + escapeHtml(r.name) + '</span></td>' +
        ciudad +
        '<td class="time num">' + r.timeShort + '</td>' +
        '<td class="diff num">' + dif + '</td>' +
        '<td class="vel num"><span class="vel-wrap">' +
          '<span class="vel-bar" aria-hidden="true"><i style="width:' + velWidth(r.vel) + '"></i></span>' +
          vel(r.vel) +
        '</span></td>' +
      '</tr>';
  }

  /* ---------- tarjeta (móvil) ---------- */
  function tarjeta(r, i) {
    var podium = r.pos <= 3 ? ' rank--' + r.pos : '';
    var dif = r.diff ? r.diff : 'Líder del grupo';
    return '' +
      '<li class="card card--' + Math.min(r.pos, 3) + ' reveal" style="--i:' + (i % 12) + '">' +
        '<div class="card__top">' +
          '<span class="rank' + podium + '">' + r.pos + '</span>' +
          '<div>' +
            '<h3 class="card__name">' + escapeHtml(r.name) + '</h3>' +
            '<p class="card__meta">' +
              '<span class="dorsal">#' + r.dorsal + '</span>' +
              (r.city ? '<span>' + escapeHtml(r.city) + '</span>' : '<span>Ciudad sin dato</span>') +
            '</p>' +
          '</div>' +
          '<div class="card__time">' + r.timeShort +
            '<span class="card__diff">' + dif + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="card__foot">' +
          '<span>Vel. prom. ' + vel(r.vel) + ' km/h</span>' +
          '<span class="vel-bar" aria-hidden="true"><i style="width:' + velWidth(r.vel) + '"></i></span>' +
          '<span>General #' + r.general + '</span>' +
        '</div>' +
      '</li>';
  }

  /* ---------- grupos por género ---------- */
  function pintarGrupos(lista) {
    if (!lista.length) {
      els.groups.innerHTML = '';
      els.empty.hidden = false;
      return;
    }
    els.empty.hidden = true;

    var ramas = [
      { id: 'F', nombre: 'Femenino', clase: 'group--f' },
      { id: 'M', nombre: 'Masculino', clase: 'group--m' }
    ];

    var html = '';
    ramas.forEach(function (rama) {
      var sub = lista.filter(function (r) { return r.gender === rama.id; });
      if (!sub.length) return;
      var orden = ordenar(sub);
      var mejor = orden.slice().sort(function (a, b) { return a.ms - b.ms; })[0];

      html += '' +
        '<section class="group ' + rama.clase + '" aria-label="Resultados ' + rama.nombre + '">' +
          '<header class="group__head">' +
            '<h3 class="group__title">' + rama.nombre + '</h3>' +
            '<span class="group__count">' + sub.length + '</span>' +
            '<span class="group__lead">Mejor tiempo: <b>' + escapeHtml(mejor.name) + '</b> · ' + mejor.timeShort + '</span>' +
          '</header>' +
          '<div class="table-wrap">' +
            '<table>' +
              '<thead><tr>' +
                '<th scope="col" class="pos">Pos.</th>' +
                '<th scope="col" class="dorsal">Dorsal</th>' +
                '<th scope="col" class="name">Atleta</th>' +
                '<th scope="col" class="city">Ciudad</th>' +
                '<th scope="col" class="time num">Tiempo</th>' +
                '<th scope="col" class="diff num">Dif.</th>' +
                '<th scope="col" class="vel num">Vel. prom.</th>' +
              '</tr></thead>' +
              '<tbody>' + orden.map(filaTabla).join('') + '</tbody>' +
            '</table>' +
          '</div>' +
          '<ul class="cards">' + orden.map(tarjeta).join('') + '</ul>' +
        '</section>';
    });

    els.groups.innerHTML = html;
  }

  /* ---------- select de ciudades ---------- */
  function llenarCiudades() {
    var cuenta = {};
    var sinDato = 0;
    RESULTS.forEach(function (r) {
      if (r.city) cuenta[r.city] = (cuenta[r.city] || 0) + 1;
      else sinDato += 1;
    });

    var ciudades = Object.keys(cuenta).sort(function (a, b) {
      return a.localeCompare(b, 'es', { sensitivity: 'base' });
    });

    var html = '<option value="all">Todas las ciudades</option>';
    ciudades.forEach(function (c) {
      html += '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + ' (' + cuenta[c] + ')</option>';
    });
    if (sinDato) {
      html += '<option value="__none__">Sin ciudad registrada (' + sinDato + ')</option>';
    }
    els.city.innerHTML = html;
    els.city.value = state.city;
  }

  /* ---------- render ---------- */
  function render() {
    var lista = RESULTS.filter(coincide);
    pintarResumen(lista);
    pintarPodio(lista);
    pintarGrupos(lista);

    var hayFiltros = !!(state.q || state.gender !== 'all' || state.city !== 'all' || state.sort !== 'pos');
    els.reset.disabled = !hayFiltros;
    els.qClear.hidden = !state.q;
  }

  /* ---------- eventos ---------- */
  els.q.addEventListener('input', function () {
    state.q = normaliza(els.q.value);
    render();
  });

  els.qClear.addEventListener('click', function () {
    els.q.value = '';
    state.q = '';
    els.q.focus();
    render();
  });

  Array.prototype.forEach.call(
    document.querySelectorAll('input[name="gender"]'),
    function (radio) {
      radio.addEventListener('change', function () {
        if (radio.checked) { state.gender = radio.value; render(); }
      });
    }
  );

  els.city.addEventListener('change', function () {
    state.city = els.city.value;
    render();
  });

  els.sort.addEventListener('change', function () {
    state.sort = els.sort.value;
    render();
  });

  function limpiar() {
    state = { q: '', gender: 'all', city: 'all', sort: 'pos' };
    els.q.value = '';
    els.city.value = 'all';
    els.sort.value = 'pos';
    document.getElementById('g-all').checked = true;
    render();
  }

  els.reset.addEventListener('click', limpiar);
  els.emptyReset.addEventListener('click', limpiar);

  /* ---------- arranque ---------- */
  llenarCiudades();
  render();
})();
