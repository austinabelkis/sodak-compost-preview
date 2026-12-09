/* SoDak Compost site script: live drop-off status, item search, shop request and forms.
   All content comes from the data files in src/_data; nothing here needs editing to change hours or items. */
(function () {
  'use strict';

  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function each(sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); }
  function readJson(id) {
    var el = document.getElementById(id);
    if (!el) return null;
    try { return JSON.parse(el.textContent); } catch (e) { return null; }
  }

  var site = readJson('site-data') || {};

  /* ---------- Live drop-off status ---------- */
  (function () {
    if (!site.locations) return;
    var parts = {};
    try {
      new Intl.DateTimeFormat('en-US', {
        timeZone: site.timezone || 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric',
        hour: 'numeric', minute: 'numeric', hour12: false
      }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    } catch (e) { return; }
    var y = parseInt(parts.year, 10), mo = parseInt(parts.month, 10), d = parseInt(parts.day, 10);
    var now = (parseInt(parts.hour, 10) % 24) * 60 + parseInt(parts.minute, 10);
    if (isNaN(y) || isNaN(mo) || isNaN(d) || isNaN(now)) return;
    var base = Date.UTC(y, mo - 1, d);

    function dayAt(offset) {
      var dt = new Date(base + offset * 86400000);
      return { iso: dt.toISOString().slice(0, 10), month: dt.getUTCMonth() + 1, date: dt.getUTCDate(), dow: dt.getUTCDay() };
    }
    function minutes(t) { var p = String(t).split(':'); return parseInt(p[0], 10) * 60 + (parseInt(p[1], 10) || 0); }
    function fmt(min) {
      var h = Math.floor(min / 60), m = min % 60;
      return (h % 12 === 0 ? 12 : h % 12) + (m ? ':' + (m < 10 ? '0' : '') + m : '') + ' ' + (h >= 12 ? 'PM' : 'AM');
    }
    function seasonFor(loc, month) {
      for (var i = 0; i < loc.seasons.length; i++) if (loc.seasons[i].months.map(Number).indexOf(month) !== -1) return loc.seasons[i];
      return null;
    }
    function slotsFor(loc, day) {
      var season = seasonFor(loc, day.month);
      if (!season) return [];
      return season.staffed.filter(function (s) { return s.day === DAYS[day.dow]; })
        .map(function (s) { return [minutes(s.open), minutes(s.close)]; })
        .sort(function (a, b) { return a[0] - b[0]; });
    }
    function closureFor(loc, day) {
      var list = site.closures || [];
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c.date === day.iso && (!c.location || c.location === 'all' || c.location === loc.id)) return c;
      }
      return null;
    }
    function status(loc) {
      var today = dayAt(0), closedToday = closureFor(loc, today), i, j, slots;
      if (!closedToday) {
        slots = slotsFor(loc, today);
        for (j = 0; j < slots.length; j++) {
          if (now >= slots[j][0] && now < slots[j][1]) return { cls: 'open', pill: 'Staffed now', next: 'Bucket swap until ' + fmt(slots[j][1]) };
        }
      }
      var next = '';
      for (i = 0; i < 21 && !next; i++) {
        var day = dayAt(i);
        if (closureFor(loc, day)) continue;
        slots = slotsFor(loc, day);
        for (j = 0; j < slots.length; j++) {
          if (i === 0 && now >= slots[j][0]) continue;
          var label = i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAYS[day.dow] + (i > 6 ? ', ' + MONTHS[day.month - 1] + ' ' + day.date : '');
          next = 'Next bucket swap ' + label + ', ' + fmt(slots[j][0]) + ' to ' + fmt(slots[j][1]);
          break;
        }
      }
      if (closedToday) return { cls: 'closed', pill: 'Closed today', next: (closedToday.note ? closedToday.note + '. ' : '') + next };
      return { cls: '', pill: 'Self-serve only', next: next };
    }

    site.locations.forEach(function (loc) {
      var s = status(loc);
      each('[data-loc="' + loc.id + '"]', function (box) {
        each('[data-pill]', function (el) { el.textContent = s.pill; el.className = 'pill' + (s.cls ? ' ' + s.cls : ''); }, box);
        each('[data-next]', function (el) { el.textContent = s.next; }, box);
      });
    });
    each('[data-today]', function (el) { el.textContent = DAYS[dayAt(0).dow] + ', Sioux Falls time'; });

    /* Show the current season: mark it in the full table, hide the others elsewhere. */
    each('[data-months]', function (el) {
      var current = el.getAttribute('data-months').split(',').map(Number).indexOf(mo) !== -1;
      if (el.getAttribute('data-season-mode') === 'mark') { if (current) el.className = 'now'; return; }
      if (!current) el.hidden = true;
      else each('[data-season-tag]', function (tag) { tag.hidden = true; }, el);
    });

    /* Announcement bar, unless a custom announcement is set in site.json. */
    each('[data-season-note]', function (el) {
      for (var i = 0; i < site.locations.length; i++) {
        var loc = site.locations[i];
        if (loc.seasons.length < 2) continue;
        var season = seasonFor(loc, mo);
        if (season) { el.textContent = season.name + ' are in effect at ' + loc.name + ', ' + season.label + '.'; return; }
      }
    });

    /* Hide closures and events that have passed. */
    var todayIso = dayAt(0).iso;
    each('[data-closures]', function (section) {
      var shown = 0;
      each('[data-closure-date]', function (li) { if (li.getAttribute('data-closure-date') < todayIso) li.hidden = true; else shown++; }, section);
      if (!shown) section.hidden = true;
    });
    each('[data-events]', function (box) {
      var shown = 0;
      each('[data-event-date]', function (card) { if (card.getAttribute('data-event-date') < todayIso) card.hidden = true; else shown++; }, box);
      each('[data-events-empty]', function (el) { el.hidden = shown > 0; }, box);
    });
  })();

  /* ---------- "Can I compost this?" search ---------- */
  (function () {
    var items = readJson('accepted-data'), input = document.getElementById('item'), list = document.getElementById('results');
    if (!items || !input || !list) return;
    var words = { yes: 'Yes', no: 'No' };
    function row(it) {
      var li = document.createElement('li');
      var text = document.createElement('span'); text.textContent = it.name;
      if (it.detail) { var small = document.createElement('small'); small.textContent = it.detail; text.appendChild(small); }
      var tag = document.createElement('span'); tag.className = 'tag ' + it.status; tag.textContent = words[it.status] || it.status;
      li.appendChild(text); li.appendChild(tag);
      return li;
    }
    function render() {
      var terms = input.value.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 1; })
        .map(function (w) { return w.length > 3 ? w.replace(/s$/, '') : w; });
      var hits;
      if (!terms.length) {
        hits = items.filter(function (it) { return it.status === 'yes'; }).slice(0, 5);
      } else {
        hits = items.map(function (it) {
          var name = it.name.toLowerCase(), all = name + ' ' + (it.detail || '').toLowerCase() + ' ' + (it.keywords || '').toLowerCase();
          var score = 0;
          for (var i = 0; i < terms.length; i++) {
            var re = new RegExp('(^|[^a-z0-9])' + terms[i]);
            if (!re.test(all)) return null;          // every word must match
            score += re.test(name) ? 2 : 1;
          }
          return { it: it, score: score };
        }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 6).map(function (h) { return h.it; });
      }
      list.innerHTML = '';
      if (!hits.length) {
        var li = document.createElement('li');
        li.textContent = list.getAttribute('data-not-found') || 'Not on the list.';
        list.appendChild(li);
        return;
      }
      hits.forEach(function (it) { list.appendChild(row(it)); });
    }
    input.addEventListener('input', render);
    render();
  })();

  /* ---------- Shop: build a request ---------- */
  (function () {
    var products = readJson('products-data'), list = document.getElementById('orderList'), total = document.getElementById('orderTotal'), field = document.getElementById('or-order');
    if (!products || !list || !total || !field) return;
    var empty = list.textContent.trim();
    var qty = products.map(function () { return 0; });
    function draw() {
      var sum = 0, lines = [];
      list.innerHTML = '';
      products.forEach(function (p, i) {
        if (!qty[i]) return;
        sum += qty[i] * p.price;
        lines.push(qty[i] + ' x ' + p.name + ' ($' + qty[i] * p.price + ')');
        var li = document.createElement('li');
        var a = document.createElement('span'); a.textContent = qty[i] + ' × ' + p.name;
        var right = document.createElement('span'); right.textContent = '$' + qty[i] * p.price + ' ';
        var rm = document.createElement('button');
        rm.type = 'button'; rm.className = 'btn btn-line btn-sm'; rm.textContent = 'Remove';
        rm.setAttribute('aria-label', 'Remove one ' + p.name);
        rm.addEventListener('click', function () { qty[i]--; draw(); });
        right.appendChild(rm);
        li.appendChild(a); li.appendChild(right); list.appendChild(li);
      });
      if (!sum) { var li = document.createElement('li'); li.textContent = empty; list.appendChild(li); }
      total.textContent = '$' + sum;
      field.value = lines.length ? lines.join('\n') + '\nTotal: $' + sum : '';
    }
    each('[data-add]', function (b) {
      b.hidden = false;
      b.addEventListener('click', function () { qty[parseInt(b.getAttribute('data-add'), 10)]++; draw(); });
    });
  })();

  /* ---------- Forms ----------
     With a form service set in site.json (forms.endpoint) the message is posted there.
     Without one, the visitor's email app opens with the message filled in. */
  each('form[data-form]', function (form) {
    var note = form.parentNode.querySelector('.form-note');
    function say(msg) { if (note) note.textContent = msg; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var trap = form.querySelector('.hp input');
      if (trap && trap.value) return;
      var subject = form.getAttribute('data-subject') || 'Website message';
      var endpoint = form.getAttribute('data-endpoint');
      var thanks = form.getAttribute('data-thanks') || 'Thanks. Your message has been sent.';
      var fallback = 'Sorry, that did not send. Please email ' + site.email + '.';

      if (endpoint && window.fetch && window.FormData) {
        var body = new FormData(form);
        body.delete('website');
        body.append('subject', subject);
        var key = form.getAttribute('data-access-key');
        if (key) body.append('access_key', key);
        var button = form.querySelector('button[type="submit"]');
        if (button) button.disabled = true;
        say('Sending…');
        fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: body })
          .then(function (res) { if (!res.ok) throw new Error('send failed'); form.reset(); say(thanks); })
          .catch(function () { say(fallback); })
          .then(function () { if (button) button.disabled = false; });
        return;
      }

      var lines = [];
      each('input, select, textarea', function (el) {
        if (!el.name || el.name === 'website' || !el.value) return;
        lines.push((el.getAttribute('data-label') || el.name) + ': ' + el.value);
      }, form);
      window.location.href = 'mailto:' + site.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
      say('Your email app should open with this message ready to send. If it does not, write to ' + site.email + '.');
    });
  });
})();
