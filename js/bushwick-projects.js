/* ==========================================================================
   Bushwick Roofing: projects.html
   Loads after js/bushwick.js.
     1. Filter chips + pager: 6 photos per page on every screen size. The
        pager works on the filtered set and goes back to page 1 when the
        filter changes. It hides when everything fits on one page.
     2. Lightbox: a native <dialog>, so Esc closes it and focus stays inside.
        Prev / Next walk through the whole filtered set, not just one page.
   The HTML already shows page 1 (cards 7+ carry `hidden`), so nothing jumps
   while this file loads; a <noscript> style shows every card without JS.
   ========================================================================== */
(function () {
  'use strict';

  var PER_PAGE = 6;
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var grid = document.querySelector('[data-project-grid]');
  if (!grid) return;
  var cards = $$('.bw-pj-card', grid);
  var chips = $$('.bw-pj-chip[data-filter]');
  var count = document.querySelector('[data-project-count]');
  var pager = document.querySelector('[data-pager]');
  var heading = document.getElementById('gallery-title');
  var PHONE = window.matchMedia('(max-width: 40rem)');
  var onChange = function (mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else mq.addListener(fn); };

  var filter = 'all', page = 1, pages = 1;

  function filtered() {
    return cards.filter(function (c) { return filter === 'all' || c.getAttribute('data-service') === filter; });
  }
  function pageOf(card) {
    var i = filtered().indexOf(card);
    return i < 0 ? 1 : Math.floor(i / PER_PAGE) + 1;
  }


  /* 1. Filter + pager -------------------------------------------------------- */
  function render() {
    var set = filtered();
    pages = Math.max(1, Math.ceil(set.length / PER_PAGE));
    page = Math.min(Math.max(1, page), pages);
    var first = (page - 1) * PER_PAGE;
    var shown = set.slice(first, first + PER_PAGE);
    cards.forEach(function (c) { c.hidden = shown.indexOf(c) === -1; });
    if (count) {
      count.textContent = pages === 1
        ? 'Showing ' + set.length + (set.length === 1 ? ' photo' : ' photos')
        : 'Showing ' + (first + 1) + '–' + (first + shown.length) + ' of ' + set.length + ' photos';
    }
    buildPager();
  }

  // Which page numbers to show. Phones have room for 5 slots between the
  // arrows, larger screens 7; first and last always show, gaps become "…".
  function slots() {
    var max = PHONE.matches ? 5 : 7, out = [], i;
    if (pages <= max) { for (i = 1; i <= pages; i++) out.push(i); return out; }
    var mid = max - 2, side = (max - 5) / 2;
    if (page <= max - 3) {
      for (i = 1; i <= mid; i++) out.push(i);
      out.push('gap', pages);
    } else if (page >= pages - (max - 4)) {
      out.push(1, 'gap');
      for (i = pages - mid + 1; i <= pages; i++) out.push(i);
    } else {
      out.push(1, 'gap');
      for (i = page - side; i <= page + side; i++) out.push(i);
      out.push('gap', pages);
    }
    return out;
  }

  function button(label, target, opts) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'bw-pj-pager__btn' + (opts.cls ? ' ' + opts.cls : '');
    b.innerHTML = label;
    if (opts.aria) b.setAttribute('aria-label', opts.aria);
    if (opts.current) b.setAttribute('aria-current', 'page');
    if (opts.disabled) b.disabled = true;
    else b.addEventListener('click', function () { goTo(target); });
    var li = document.createElement('li');
    li.appendChild(b);
    return li;
  }

  function buildPager() {
    if (!pager) return;
    pager.hidden = pages < 2;
    pager.textContent = '';
    if (pages < 2) return;
    var ul = document.createElement('ul');
    ul.className = 'bw-pj-pager__list';
    ul.appendChild(button('<span aria-hidden="true">&lsaquo;</span><span class="bw-pj-pager__word">Prev</span>', page - 1,
      { cls: 'bw-pj-pager__btn--step', aria: 'Previous page', disabled: page === 1 }));
    slots().forEach(function (n) {
      if (n === 'gap') {
        var gap = document.createElement('li');
        gap.className = 'bw-pj-pager__gap';
        gap.setAttribute('aria-hidden', 'true');
        gap.textContent = '…';
        ul.appendChild(gap);
      } else {
        ul.appendChild(button(String(n), n, { aria: 'Page ' + n, current: n === page }));
      }
    });
    ul.appendChild(button('<span class="bw-pj-pager__word">Next</span><span aria-hidden="true">&rsaquo;</span>', page + 1,
      { cls: 'bw-pj-pager__btn--step', aria: 'Next page', disabled: page === pages }));
    pager.appendChild(ul);
  }

  // Page change: show the new six, then bring the top of the grid back into
  // view and move focus to the (visually hidden) gallery heading.
  function goTo(n) {
    if (n < 1 || n > pages || n === page) return;
    page = n;
    render();
    grid.scrollIntoView({ block: 'start' });
    if (heading) heading.focus({ preventScroll: true });
  }

  function applyFilter(service) {
    filter = service;
    page = 1;
    chips.forEach(function (chip) { chip.setAttribute('aria-pressed', String(chip.getAttribute('data-filter') === service)); });
    render();
  }
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () { applyFilter(chip.getAttribute('data-filter')); });
  });
  onChange(PHONE, buildPager);
  render();


  /* 2. Lightbox -------------------------------------------------------------- */
  var lb = document.getElementById('project-lightbox');
  if (!lb) return;
  var q = function (sel) { return lb.querySelector(sel); };
  var el = {
    img: q('[data-lb-img]'), service: q('[data-lb-service]'), serviceText: q('[data-lb-service-text]'),
    title: q('[data-lb-title]'), icon: q('[data-lb-icon]'), building: q('[data-lb-building]'),
    roof: q('[data-lb-roof]'), scope: q('[data-lb-scope]'),
    count: q('[data-lb-count]'), prev: q('[data-lb-prev]'), next: q('[data-lb-next]'), close: q('[data-lb-close]')
  };
  var list = [], index = 0, opener = null;
  var text = function (card, sel) { var n = card.querySelector(sel); return n ? n.textContent.trim() : ''; };

  function show() {
    var card = list[index];
    var img = card.querySelector('.bw-pj-card__media img');
    img.loading = 'eager';   // a card on another page may not have loaded yet
    el.img.src = img.currentSrc || img.src;
    el.img.alt = img.alt;
    el.img.width = +img.getAttribute('width');
    el.img.height = +img.getAttribute('height');
    el.service.textContent = el.serviceText.textContent = text(card, '.bw-pj-tag');
    el.title.textContent = text(card, '.bw-pj-card__title');
    var use = card.querySelector('.bw-pj-card__type use');
    if (use && el.icon) el.icon.setAttribute('href', use.getAttribute('href'));
    el.building.textContent = text(card, '[data-building]');
    el.roof.textContent = [text(card, '[data-roof]'), text(card, '[data-work]')].filter(Boolean).join(' · ');
    el.scope.textContent = text(card, '.bw-pj-card__scope');
    el.count.textContent = 'Photo ' + (index + 1) + ' of ' + list.length;
    el.prev.hidden = el.next.hidden = list.length < 2;
  }

  function open(card) {
    list = filtered();
    index = Math.max(0, list.indexOf(card));
    opener = card.querySelector('.bw-pj-card__open');
    show();
    document.documentElement.classList.add('bw-pj-lock');
    if (typeof lb.showModal === 'function') lb.showModal(); else lb.setAttribute('open', '');
    el.close.focus();
  }
  function close() {
    if (typeof lb.close === 'function' && lb.open) lb.close();
    else { lb.removeAttribute('open'); onClosed(); }
  }
  function onClosed() {
    document.documentElement.classList.remove('bw-pj-lock');
    // The reader may have paged past this page of the grid: turn the grid to
    // the photo they ended on, then return focus to it.
    var current = list[index];
    if (current && current.hidden) { page = pageOf(current); render(); }
    var target = current && !current.hidden ? current.querySelector('.bw-pj-card__open') : opener;
    if (!target) return;
    target.focus({ preventScroll: true });
    var r = (current || target).getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) (current || target).scrollIntoView({ block: 'center' });
  }
  function step(d) {
    if (list.length < 2) return;
    index = (index + d + list.length) % list.length;
    show();
  }

  cards.forEach(function (card) {
    var btn = card.querySelector('.bw-pj-card__open');
    if (btn) btn.addEventListener('click', function () { open(card); });
  });
  el.prev.addEventListener('click', function () { step(-1); });
  el.next.addEventListener('click', function () { step(1); });
  el.close.addEventListener('click', close);
  lb.addEventListener('close', onClosed);
  // A click on the dimmed backdrop (the dialog box itself, outside its content) closes it.
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'Escape' && typeof lb.showModal !== 'function') close();
  });

  // Swipe between photos inside the lightbox on touch screens.
  var stage = q('.bw-pj-lb__stage'), sx = null;
  stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  });
}());
