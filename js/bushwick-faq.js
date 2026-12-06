/* ==========================================================================
   Bushwick Roofing: faq.html
   Loads after js/bushwick.js (which keeps one answer open at a time).
     1. Live search over the questions and answers
     2. Topic rail follows the reader (sidebar on desktop, chip row on phones)
   ========================================================================== */
(function () {
  'use strict';

  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var groups = $$('.bw-fq-group');
  if (!groups.length) return;
  var rail = document.querySelector('.bw-fq-rail');
  var railLinks = rail ? $$('a[href^="#"]', rail) : [];
  function linkFor(id) { return railLinks.filter(function (a) { return a.getAttribute('href') === '#' + id; })[0]; }


  /* 1. Live search ----------------------------------------------------------
     Hides questions that don't match, hides empty topics, updates the counts
     in the rail, and opens only the first match on the page. */
  var search = document.getElementById('faq-search');
  if (search) {
    var status = document.querySelector('[data-faq-status]');
    var empty = document.querySelector('[data-faq-empty]');
    var defaultStatus = status ? status.textContent : '';
    var timer;
    var norm = function (s) { return s.toLowerCase().replace(/\s+/g, ' ').trim(); };

    function runSearch() {
      var q = norm(search.value), matches = 0, opened = false;
      groups.forEach(function (group) {
        var inGroup = 0;
        $$('details', group).forEach(function (d) {
          var hit = !q || norm(d.textContent).indexOf(q) !== -1;
          d.hidden = !hit;
          if (q) {
            d.open = hit && !opened;
            if (hit) opened = true;
          } else {
            d.open = false;
          }
          if (hit) inGroup++;
        });
        group.hidden = inGroup === 0;
        matches += inGroup;
        var link = linkFor(group.id);
        if (link) {
          link.parentNode.classList.toggle('is-empty', inGroup === 0);
          var c = link.querySelector('.bw-fq-rail__count');
          if (c) c.textContent = inGroup;
        }
      });
      if (empty) empty.hidden = matches !== 0;
      if (status) {
        var term = search.value.trim();
        status.textContent = !q ? defaultStatus
          : matches === 0 ? 'No questions match “' + term + '”'
          : matches + (matches === 1 ? ' question matches' : ' questions match') + ' “' + term + '”';
      }
      if (typeof updateRail === 'function') updateRail();
    }

    search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(runSearch, 120); });
    search.addEventListener('search', runSearch);
    var clear = document.querySelector('[data-faq-clear]');
    if (clear) clear.addEventListener('click', function () { search.value = ''; runSearch(); search.focus(); });
  }


  /* 2. Topic rail -----------------------------------------------------------
     Active topic = the last visible group whose heading has passed a line just
     under the sticky header (or under the sticky chip row on small screens). */
  var updateRail = null;
  if (rail && railLinks.length) {
    var CHIPS = window.matchMedia('(max-width: 60rem)');
    var activeId = null;

    var setActive = function (id) {
      if (id === activeId) return;
      activeId = id;
      railLinks.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-active', on);
        if (on) {
          a.setAttribute('aria-current', 'true');
          // Chip row: keep the active topic in view inside the scroller.
          var list = a.closest('.bw-fq-rail__list');
          if (list && list.scrollWidth > list.clientWidth) {
            list.scrollTo({ left: a.parentNode.offsetLeft - 16, behavior: 'smooth' });
          }
        } else {
          a.removeAttribute('aria-current');
        }
      });
    };

    var ticking = false;
    updateRail = function () {
      ticking = false;
      var railBox = rail.getBoundingClientRect();
      var line = CHIPS.matches && railBox.bottom > 0 ? railBox.bottom + 24 : window.innerHeight * 0.3;
      var visible = groups.filter(function (g) { return !g.hidden; });
      var current = null;
      visible.forEach(function (g) { if (g.getBoundingClientRect().top <= line) current = g.id; });
      if (!current && visible[0]) current = visible[0].id;
      if (current) setActive(current);
    };

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(updateRail); }
    }, { passive: true });
    window.addEventListener('resize', updateRail);
    railLinks.forEach(function (a) {
      a.addEventListener('click', function () { setActive(a.getAttribute('href').slice(1)); });
    });
    updateRail();
  }
}());
