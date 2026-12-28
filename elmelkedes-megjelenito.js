/* =====================================================================
   SZAK – Napi elmélkedések megjelenítése a weblapon
   A weblap sablonjaiban egy „szak-elmelkedes” azonosítójú doboz van (data-mod="oldal"
   a /elmelkedesek oldalon, data-mod="fooldal" a főoldalon), és ez a fájl tölti meg.
   Csak a már megjelent (reggel 6:00 után) elmélkedéseket kapja meg az adatbázistól.
   ===================================================================== */
(function () {
  var SUPABASE_URL = 'https://vnxpaiylghosiumyroep.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_EDrvUjcW8am6Ebg351x6nA_oGUoKv3N';   // nyilvános kulcs
  var CHALLENGE_ID = 'szak-2027';
  var OLDAL = '/elmelkedesek';

  var el = document.getElementById('szak-elmelkedes');
  if (!el) return;
  var mod = el.getAttribute('data-mod') || 'oldal';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function paras(t) {
    return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean)
      .map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
  }
  function datum(iso) {
    var d = new Date(iso), p = function (n) { return (n < 10 ? '0' : '') + n; };
    var hu = new Intl.DateTimeFormat('hu-HU', { timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
    var g = {}; hu.forEach(function (x) { g[x.type] = x.value; });
    return g.year ? g.year + '. ' + g.month + '. ' + g.day + '.' : d.getFullYear() + '. ' + p(d.getMonth() + 1) + '. ' + p(d.getDate()) + '.';
  }
  function ures(msg) { el.innerHTML = '<p class="szak-elm-ures">' + esc(msg) + '</p>'; }

  function teljes(e) {
    return '<article class="szak-elm">' +
      '<h2 class="szak-elm-nap">' + e.day + '. nap</h2>' +
      '<p class="szak-elm-datum">' + datum(e.published_at) + '</p>' +
      '<h3 class="szak-elm-ige">' + esc(e.ige) + '</h3>' +
      '<div class="szak-text szak-elm-szentiras">' + paras(e.szentiras) + '</div>' +
      '<h3 class="szak-elm-cim">Gondolatok</h3>' +
      '<div class="szak-text szak-elm-gondolatok">' + paras(e.gondolatok) + '</div>' +
      (e.author ? '<p class="szak-elm-szerzo">' + esc(e.author) + '</p>' : '') +
      '</article>';
  }

  function rajzolOldal(list) {
    if (!list.length) return ures('Az első elmélkedés a kihívás első napján, reggel 6 órakor jelenik meg itt.');
    var m = location.hash.match(/^#nap-(\d+)$/);
    var akt = (m && list.filter(function (e) { return e.day === +m[1]; })[0]) || list[0];
    var h = '<p class="szak-eyebrow">' + (akt === list[0] ? 'Legutóbbi elmélkedés' : 'Korábbi elmélkedés') + '</p>' + teljes(akt);
    var tobbi = list.filter(function (e) { return e !== akt; });
    if (tobbi.length) {
      h += '<h2 class="szak-elm-korabbi">' + (akt === list[0] ? 'Korábbi elmélkedések' : 'További elmélkedések') + '</h2>';
      tobbi.forEach(function (e) {
        h += '<a class="szak-list-link" href="#nap-' + e.day + '">' + e.day + '. nap · ' + esc(e.ige) + '</a>';
      });
    }
    el.innerHTML = h;
  }

  function rajzolFooldal(list) {
    if (!list.length) {
      el.innerHTML = '<p class="szak-eyebrow">Napi elmélkedés</p><p>Az első elmélkedés a kihívás első napján, reggel 6 órakor jelenik meg itt.</p>';
      return;
    }
    var e = list[0];
    el.innerHTML = '<p class="szak-eyebrow">Mai elmélkedés</p>' +
      '<div class="post-preview"><a href="' + OLDAL + '#nap-' + e.day + '">' +
      '<h2 class="post-title">' + e.day + '. nap</h2><h3 class="post-subtitle">' + esc(e.ige) + '</h3></a>' +
      '<p class="post-meta">' + datum(e.published_at) + '</p></div>' +
      '<div class="szak-home-actions"><a class="btn" href="' + OLDAL + '#nap-' + e.day + '">Elolvasom</a>' +
      (list.length > 1 ? '<a class="btn szak-btn-ghost" href="' + OLDAL + '">Korábbi elmélkedések</a>' : '') + '</div>';
  }

  el.innerHTML = '<p class="szak-elm-ures">Betöltés…</p>';
  fetch(SUPABASE_URL + '/rest/v1/rpc/published_reflections', {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_challenge: CHALLENGE_ID }),
  })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (list) {
      if (mod === 'fooldal') return rajzolFooldal(list);
      rajzolOldal(list);
      window.addEventListener('hashchange', function () { rajzolOldal(list); window.scrollTo(0, el.getBoundingClientRect().top + window.pageYOffset - 120); });
    })
    .catch(function () { ures('Az elmélkedést most nem sikerült betölteni. Próbáld újra pár perc múlva.'); });
})();
